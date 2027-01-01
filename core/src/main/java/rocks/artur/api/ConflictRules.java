package rocks.artur.api;

import rocks.artur.domain.CharacterisationResult;
import rocks.artur.domain.ConflictRule;
import rocks.artur.domain.ConflictRule.*;
import rocks.artur.domain.FilterCriteria;
import rocks.artur.domain.Property;

import java.util.List;
import java.util.UUID;

public interface ConflictRules {
    List<Pattern> overview(String dataset, FilterCriteria<CharacterisationResult> filter, Property property, int offset);
    List<Saved> list(String dataset);
    Saved save(String dataset, ConflictRule rule);
    void delete(String dataset, UUID id);
    Preview preview(String dataset, FilterCriteria<CharacterisationResult> filter, List<ConflictRule> rules);
    Preview apply(String dataset, FilterCriteria<CharacterisationResult> filter, List<ConflictRule> rules, String revision);
}
