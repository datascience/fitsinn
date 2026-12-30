package rocks.artur.domain;

import org.junit.jupiter.api.Test;
import rocks.artur.domain.ConflictRule.Report;

import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static rocks.artur.domain.Property.*;

class ConflictRuleTest {
    private final Set<Report> reports = Set.of(new Report("Droid", "Markdown"), new Report("Jhove", "Text"));

    @Test
    void preservesBlankSourcesButRequiresBothFields() {
        assertEquals("", new Report("", "Text").source());
        assertEquals("  ", new Report("  ", "Text").source());
        assertThrows(IllegalArgumentException.class, () -> new Report(null, "Text"));
        assertThrows(IllegalArgumentException.class, () -> new Report("Droid", null));
    }

    @Test
    void requiresAnActualDisagreementOnTheTargetAndAnExistingWinner() {
        assertThrows(IllegalArgumentException.class, () -> new ConflictRule("", "", FORMAT, "PDF", Map.of(FORMAT, reports)));
        assertThrows(IllegalArgumentException.class, () -> new ConflictRule("", "", FORMAT, "Text", Map.of(MIMETYPE, reports)));
        assertThrows(IllegalArgumentException.class, () -> new ConflictRule("", "", FORMAT, "Text",
                Map.of(FORMAT, Set.of(new Report("A", "Text"), new Report("B", "Text")))));
        assertThrows(IllegalArgumentException.class, () -> new ConflictRule("", "", FORMAT, "Text",
                Map.of(FORMAT, reports, SIZE, Set.of())));
    }

    @Test
    void supportsUnnamedPreviewsAndAdditionalConditions() {
        ConflictRule rule = new ConflictRule(null, null, FORMAT, "Text",
                Map.of(FORMAT, reports, SIZE, Set.of(new Report("FITS", "900"))));
        assertEquals("", rule.name());
        assertEquals("Text", rule.keep());
    }
}
