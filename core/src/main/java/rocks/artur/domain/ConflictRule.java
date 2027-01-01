package rocks.artur.domain;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** All conditions must match the complete set of source-value pairs for their property. */
public record ConflictRule(String name, String description, Property property, String keep,
                           Map<Property, Set<SourceValue>> conditions) {
    public record SourceValue(String source, String value) {
        public SourceValue {
            // FITS can omit the tool name. Keep the raw source for exact matches and exclusions.
            if (source == null || value == null)
                throw new IllegalArgumentException("Each condition entry needs a source and a value.");
        }
    }

    public ConflictRule {
        name = name == null ? "" : name.strip();
        description = description == null ? "" : description.strip();
        if (name.length() > 100 || description.length() > 500 || property == null ||
                conditions == null || !conditions.containsKey(property) ||
                conditions.values().stream().anyMatch(pairs -> pairs == null || pairs.isEmpty()
                        || pairs.stream().anyMatch(pair -> pair == null)))
            throw new IllegalArgumentException("Invalid rule conditions or details.");

        Set<SourceValue> target = conditions.get(property);
        if (target.stream().map(SourceValue::value).distinct().count() < 2 ||
                target.stream().noneMatch(pair -> pair.value().equals(keep)))
            throw new IllegalArgumentException("Choose a reported value from a conflicting property.");
    }

    public record Saved(UUID id, ConflictRule rule) {}
    public record Pattern(Property property, List<SourceValue> reports, long count, String example) {}
    public record Preview(long conflicts, long files, List<String> examples, String revision) {}
}
