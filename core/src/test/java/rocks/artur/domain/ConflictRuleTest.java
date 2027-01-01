package rocks.artur.domain;

import org.junit.jupiter.api.Test;
import rocks.artur.domain.ConflictRule.SourceValue;

import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static rocks.artur.domain.Property.*;

class ConflictRuleTest {
    private final Set<SourceValue> sourceValues = Set.of(new SourceValue("Droid", "Markdown"), new SourceValue("Jhove", "Text"));

    @Test
    void preservesBlankSourcesButRequiresBothFields() {
        assertEquals("", new SourceValue("", "Text").source());
        assertEquals("  ", new SourceValue("  ", "Text").source());
        assertThrows(IllegalArgumentException.class, () -> new SourceValue(null, "Text"));
        assertThrows(IllegalArgumentException.class, () -> new SourceValue("Droid", null));
    }

    @Test
    void requiresAnActualDisagreementOnTheTargetAndAnExistingWinner() {
        assertThrows(IllegalArgumentException.class, () -> new ConflictRule("", "", FORMAT, "PDF", Map.of(FORMAT, sourceValues)));
        assertThrows(IllegalArgumentException.class, () -> new ConflictRule("", "", FORMAT, "Text", Map.of(MIMETYPE, sourceValues)));
        assertThrows(IllegalArgumentException.class, () -> new ConflictRule("", "", FORMAT, "Text",
                Map.of(FORMAT, Set.of(new SourceValue("A", "Text"), new SourceValue("B", "Text")))));
        assertThrows(IllegalArgumentException.class, () -> new ConflictRule("", "", FORMAT, "Text",
                Map.of(FORMAT, sourceValues, SIZE, Set.of())));
    }

    @Test
    void supportsUnnamedPreviewsAndAdditionalConditions() {
        ConflictRule rule = new ConflictRule(null, null, FORMAT, "Text",
                Map.of(FORMAT, sourceValues, SIZE, Set.of(new SourceValue("FITS", "900"))));
        assertEquals("", rule.name());
        assertEquals("Text", rule.keep());
    }
}
