package rocks.artur.clickhouse;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import rocks.artur.api.ConflictRules;
import rocks.artur.domain.CharacterisationResult;
import rocks.artur.domain.ConflictRule;
import rocks.artur.domain.ConflictRule.*;
import rocks.artur.domain.FilterCriteria;
import rocks.artur.domain.Property;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

public class ClickhouseConflictRules implements ConflictRules {
    private final JdbcTemplate db;
    private final CharacterisationResultClickhouseRepository repository;
    private final ObjectMapper json;

    public ClickhouseConflictRules(JdbcTemplate db, CharacterisationResultClickhouseRepository repository, ObjectMapper json) {
        this.db = db;
        this.repository = repository;
        this.json = json;
    }

    private void checkDataset(String dataset) {
        if (dataset == null || !dataset.matches("[a-zA-Z_][a-zA-Z_0-9]*") || !repository.listDatasets().contains(dataset))
            throw new IllegalArgumentException("Select an existing dataset.");
    }

    // Hex keeps separators unambiguous even in arbitrary tool names, paths and metadata.
    private static String hex(String value) {
        return HexFormat.of().withUpperCase().formatHex(value.getBytes(StandardCharsets.UTF_8));
    }

    private static String decode(String encoded) {
        return new String(HexFormat.of().parseHex(encoded), StandardCharsets.UTF_8);
    }

    private static final String SIGNATURE =
            "arrayStringConcat(arraySort(groupUniqArray(concat(hex(source), ':', hex(property_value)))), ',')";

    private static String signature(Set<SourceValue> pairs) {
        return pairs.stream().map(pair -> hex(pair.source()) + ":" + hex(pair.value()))
                .sorted().collect(Collectors.joining(","));
    }

    private static List<SourceValue> sourceValues(String signature) {
        return Arrays.stream(signature.split(",")).map(pair -> {
            String[] parts = pair.split(":", -1);
            return new SourceValue(decode(parts[0]), decode(parts[1]));
        }).toList();
    }

    private String scope(String dataset, FilterCriteria<CharacterisationResult> filter) {
        return filter == null ? "" : " AND file_path IN (" + repository.convert(filter, dataset) + ")";
    }

    @Override
    public List<Pattern> overview(String dataset, FilterCriteria<CharacterisationResult> filter, Property property, int offset) {
        checkDataset(dataset);
        String sql = """
                SELECT property, reports, count() AS frequency, min(file_path)
                FROM (
                    SELECT file_path, property, %s AS reports FROM %s
                    WHERE 1 %s %s
                    GROUP BY file_path, property HAVING uniqExact(property_value) > 1
                )
                GROUP BY property, reports ORDER BY frequency DESC, property, reports
                LIMIT 25 OFFSET %d
                """.formatted(SIGNATURE, repository.resultsTable(dataset), scope(dataset, filter),
                property == null ? "" : "AND property = '" + property.name() + "'", offset);
        return db.query(sql, (rs, i) -> new Pattern(Property.valueOf(rs.getString(1)), sourceValues(rs.getString(2)),
                rs.getLong(3), rs.getString(4)));
    }

    private void ensureRules(String dataset) {
        checkDataset(dataset);
        db.execute("CREATE TABLE IF NOT EXISTS " + dataset +
                ".conflict_rules (id String, definition String) ENGINE = MergeTree ORDER BY id");
    }

    @Override
    public List<Saved> list(String dataset) {
        ensureRules(dataset);
        return db.query("SELECT id, definition FROM " + dataset + ".conflict_rules ORDER BY id", (rs, i) -> {
            try {
                return new Saved(UUID.fromString(rs.getString(1)), json.readValue(rs.getString(2), ConflictRule.class));
            } catch (JsonProcessingException e) {
                throw new IllegalStateException("Could not read a saved rule.", e);
            }
        });
    }

    @Override
    public synchronized Saved save(String dataset, ConflictRule rule) {
        if (rule.name().isBlank()) throw new IllegalArgumentException("Enter a rule name.");
        if (list(dataset).stream().anyMatch(saved -> saved.rule().name().equalsIgnoreCase(rule.name())))
            throw new IllegalArgumentException("This dataset already has a rule with that name.");
        UUID id = UUID.randomUUID();
        try {
            db.update("INSERT INTO " + dataset + ".conflict_rules (id, definition) VALUES (?, ?)",
                    id.toString(), json.writeValueAsString(rule));
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Invalid rule definition.", e);
        }
        return new Saved(id, rule);
    }

    @Override
    public synchronized void delete(String dataset, UUID id) {
        ensureRules(dataset);
        db.execute("ALTER TABLE " + dataset + ".conflict_rules DELETE WHERE id = '" + id + "' SETTINGS mutations_sync=1");
    }

    private String matches(String dataset, FilterCriteria<CharacterisationResult> filter, List<ConflictRule> rules) {
        checkDataset(dataset);
        if (rules.isEmpty() || rules.size() > 25 || rules.stream().anyMatch(rule -> rule == null))
            throw new IllegalArgumentException("Select between 1 and 25 rules.");
        String table = repository.resultsTable(dataset);
        String scope = scope(dataset, filter);
        String queries = rules.stream().map(rule -> {
            Set<SourceValue> rejected = rule.conditions().get(rule.property()).stream()
                    .filter(pair -> !pair.value().equals(rule.keep())).collect(Collectors.toSet());
            String properties = rule.conditions().keySet().stream()
                    .map(p -> "'" + p.name() + "'").collect(Collectors.joining(","));
            String tests = rule.conditions().entrySet().stream().map(entry ->
                    "(property = '" + entry.getKey().name() + "' AND reports = '" + signature(entry.getValue()) + "')")
                    .collect(Collectors.joining(" OR "));
            return """
                    SELECT file_path, '%s' AS target, unhex('%s') AS winner, '%s' AS rejected
                    FROM (
                        SELECT file_path, property, %s AS reports FROM %s
                        WHERE property IN (%s) %s GROUP BY file_path, property
                    )
                    WHERE %s GROUP BY file_path HAVING count() = %d
                    """.formatted(rule.property(), hex(rule.keep()), signature(rejected), SIGNATURE, table, properties, scope, tests, rule.conditions().size());
        }).collect(Collectors.joining(" UNION ALL "));
        return "SELECT file_path, target, any(winner) AS chosen, any(rejected) AS excluded, uniqExact(winner) AS choices FROM (" +
                queries + ") GROUP BY file_path, target";
    }

    private Preview summarize(String matches) {
        String sql = """
                SELECT count(), uniqExact(file_path), arrayStringConcat(groupUniqArray(5)(hex(file_path)), ','),
                       toString(groupBitXor(cityHash64(file_path, target, chosen, excluded))), max(choices)
                FROM (%s)
                """.formatted(matches);
        return db.queryForObject(sql, (rs, i) -> {
            if (rs.getInt(5) > 1) throw new IllegalArgumentException("Selected rules disagree on a value. Run them separately.");
            String paths = rs.getString(3);
            return new Preview(rs.getLong(1), rs.getLong(2),
                    paths.isEmpty() ? List.of() : Arrays.stream(paths.split(",")).map(ClickhouseConflictRules::decode).toList(),
                    rs.getLong(1) + "-" + rs.getString(4));
        });
    }

    @Override
    public Preview preview(String dataset, FilterCriteria<CharacterisationResult> filter, List<ConflictRule> rules) {
        return summarize(matches(dataset, filter, rules));
    }

    @Override
    public synchronized Preview apply(String dataset, FilterCriteria<CharacterisationResult> filter,
                                      List<ConflictRule> rules, String revision) {
        String matches = matches(dataset, filter, rules);
        // Freeze the matched keys before checking the revision. A concurrent upload must
        // never expand the set of files between confirmation and insertion.
        String batch = dataset + ".conflict_batch_" + UUID.randomUUID().toString().replace("-", "");
        db.execute("CREATE TABLE " + batch + " ENGINE = MergeTree ORDER BY (file_path, target) AS " + matches);
        try {
            Preview current = summarize("SELECT * FROM " + batch);
            if (!current.revision().equals(revision))
                throw new IllegalStateException("The matches changed. Preview the rules again.");
            if (current.conflicts() == 0) return current;
            ensureViews(dataset);
            db.execute("""
                    INSERT INTO %1$s.conflict_exclusions
                    SELECT file_path, target, unhex(splitByChar(':', pair)[1]), unhex(splitByChar(':', pair)[2])
                    FROM %2$s ARRAY JOIN splitByChar(',', excluded) AS pair
                    """.formatted(dataset, batch));
            return current;
        } finally {
            db.execute("DROP TABLE IF EXISTS " + batch + " SYNC");
        }
    }

    // Keep the original characterisation results intact. Only recompute aggregates for properties with exclusions.
    private void ensureViews(String dataset) {
        db.execute("""
                CREATE TABLE IF NOT EXISTS %s.conflict_exclusions
                (file_path String, property String, source String, property_value String)
                ENGINE = ReplacingMergeTree ORDER BY (file_path, property, source, property_value)
                """.formatted(dataset));
        db.execute("""
                CREATE VIEW IF NOT EXISTS %1$s.effective_characterisationresult AS
                SELECT * FROM %1$s.characterisationresult
                WHERE (file_path, property, source, property_value) NOT IN
                    (SELECT file_path, property, source, property_value FROM %1$s.conflict_exclusions)
                """.formatted(dataset));
        db.execute("""
                CREATE OR REPLACE VIEW %1$s.characterisationresultaggregated AS
                SELECT property, file_path, if(uniqMerge(unique_values) = 1, anyMerge(any_value), 'CONFLICT') AS property_value
                FROM %1$s.agg_characterisationresult
                WHERE (file_path, property) NOT IN (SELECT file_path, property FROM %1$s.conflict_exclusions)
                GROUP BY property, file_path
                UNION ALL
                SELECT property, file_path, if(uniqExact(r.property_value) = 1, any(r.property_value), 'CONFLICT') AS property_value
                FROM %1$s.effective_characterisationresult AS r
                WHERE (file_path, property) IN (SELECT file_path, property FROM %1$s.conflict_exclusions)
                GROUP BY property, file_path
                """.formatted(dataset));
    }
}
