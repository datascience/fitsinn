package rocks.artur.clickhouse;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import rocks.artur.api_impl.filter.FilterOperation;
import rocks.artur.api_impl.filter.SingleFilterCriteria;
import rocks.artur.domain.ConflictRule;
import rocks.artur.domain.ConflictRule.SourceValue;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static rocks.artur.domain.Property.*;

class ConflictRulesTest {
    @Test
    void sourceValuesKeepTheSavedRuleAndOverviewJsonFormats() throws Exception {
        var json = new ObjectMapper();
        var rule = json.readValue("""
                {"name":"Keep text","description":"","property":"FORMAT","keep":"Text",
                 "conditions":{"FORMAT":[{"source":"","value":"Text"},{"source":"Droid","value":"Other"}]}}
                """, ConflictRule.class);
        var pairs = List.of(new SourceValue("", "Text"), new SourceValue("Droid", "Other"));
        assertEquals(Set.copyOf(pairs), rule.conditions().get(FORMAT));

        var pattern = new ConflictRule.Pattern(FORMAT, pairs, 1, "example");
        assertEquals(json.readTree("""
                [{"source":"","value":"Text"},{"source":"Droid","value":"Other"}]
                """), json.valueToTree(pattern).get("reports"));
    }

    @Test
    @EnabledIfEnvironmentVariable(named = "FITSINN_TEST_CLICKHOUSE_URL", matches = ".+")
    void applyOnlyExactMatchesAndPreserveTheOriginalEvidence() {
        var db = new JdbcTemplate(new DriverManagerDataSource(System.getenv("FITSINN_TEST_CLICKHOUSE_URL"), "default", ""));
        var repository = new CharacterisationResultClickhouseRepository(db);
        var service = new ClickhouseConflictRules(db, repository, new ObjectMapper());
        String dataset = "test_" + UUID.randomUUID().toString().replace("-", "");
        try {
            repository.createDb(dataset);
            db.execute("""
                    INSERT INTO %s.characterisationresult VALUES
                    ('a','FORMAT','A','Text','STRING'),('a','FORMAT','B','Text','STRING'),('a','FORMAT','','Other','STRING'),
                    ('b','FORMAT','A','Text','STRING'),('b','FORMAT','B','Text','STRING'),('b','FORMAT','','Other','STRING'),
                    ('c','FORMAT','A','Text','STRING'),('c','FORMAT','B','Text','STRING'),('c','FORMAT','','Other','STRING'),
                    ('c','FORMAT','D','Other','STRING'),('a','SIZE','FITS','900','INTEGER'),('b','SIZE','FITS','800','INTEGER')
                    """.formatted(dataset));
            var pattern = service.overview(dataset, null, FORMAT, 0).get(0);
            assertEquals(2, pattern.count());
            var target = Set.copyOf(pattern.reports());
            assertTrue(target.contains(new SourceValue("", "Other")));
            var all = new ConflictRule("Text", "", FORMAT, "Text", Map.of(FORMAT, target));
            var opposite = new ConflictRule("Other", "", FORMAT, "Other", Map.of(FORMAT, target));
            var narrow = new ConflictRule("Small", "", FORMAT, "Text",
                    Map.of(FORMAT, target, SIZE, Set.of(new SourceValue("FITS", "900"))));
            var saved = service.save(dataset, narrow);
            assertEquals(List.of(saved), service.list(dataset));
            assertThrows(IllegalArgumentException.class, () -> service.save(dataset, narrow));
            assertThrows(IllegalArgumentException.class, () -> service.preview(dataset, null, List.of(all, opposite)));
            assertEquals(2, service.preview(dataset, null, List.of(all, narrow)).conflicts());
            assertEquals(1, service.preview(dataset, new SingleFilterCriteria(SIZE, FilterOperation.EQUAL, "800"), List.of(all)).files());

            var rules = List.of(narrow);
            var preview = service.preview(dataset, null, rules);
            assertEquals(List.of("a"), preview.examples());
            assertThrows(IllegalStateException.class, () -> service.apply(dataset, null, rules, "old"));
            assertEquals(3, repository.getConflictCount(dataset));
            service.apply(dataset, null, rules, preview.revision());
            service.delete(dataset, saved.id());
            assertTrue(service.list(dataset).isEmpty());
            assertEquals(2, repository.getConflictCount(dataset));
            assertEquals(0, service.preview(dataset, null, rules).files());
            assertEquals(2, repository.getCharacterisationResultsByFilepath("a", dataset).stream()
                    .filter(row -> row.getProperty() == FORMAT && row.getValue().equals("Text")).count());
            assertEquals(12, db.queryForObject("SELECT count() FROM " + dataset + ".characterisationresult", Integer.class));
        } finally {
            repository.removeDataset(dataset);
        }
    }
}
