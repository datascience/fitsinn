package rocks.artur.domain;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** All conditions must match the complete set of tool reports for their property. */
public record ConflictRule(String name, String description, Property property, String keep,
                           Map<Property, Set<Report>> conditions) {
    public record Report(String source, String value) {
        public Report {
            // FITS can omit the tool name. Keep the raw source for exact matches and exclusions.
            if (source == null || value == null)
                throw new IllegalArgumentException("A report needs a source and value.");
        }
    }

    public ConflictRule {
        name = name == null ? "" : name.strip();
        description = description == null ? "" : description.strip();
        if (name.length() > 100 || description.length() > 500 || property == null ||
                conditions == null || !conditions.containsKey(property) ||
                conditions.values().stream().anyMatch(reports -> reports == null || reports.isEmpty()
                        || reports.stream().anyMatch(report -> report == null)))
            throw new IllegalArgumentException("Invalid rule conditions or details.");

        Set<Report> target = conditions.get(property);
        if (target.stream().map(Report::value).distinct().count() < 2 ||
                target.stream().noneMatch(report -> report.value().equals(keep)))
            throw new IllegalArgumentException("Choose a reported value from a conflicting property.");
    }

    public record Saved(UUID id, ConflictRule rule) {}
    public record Pattern(Property property, List<Report> reports, long count, String example) {}
    public record Preview(long conflicts, long files, List<String> examples, String revision) {}
}
