package rocks.artur.endpoints;

import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import rocks.artur.api.ConflictRules;
import rocks.artur.domain.CharacterisationResult;
import rocks.artur.domain.ConflictRule;
import rocks.artur.domain.ConflictRule.*;
import rocks.artur.domain.FilterCriteria;
import rocks.artur.domain.Property;

import java.text.ParseException;
import java.util.List;
import java.util.UUID;

@CrossOrigin
@RestController
@Profile("clickhouse")
@RequestMapping("/conflicts")
public class ConflictController {
    private final ConflictRules service;

    public ConflictController(ConflictRules service) {
        this.service = service;
    }

    @GetMapping
    public List<Pattern> overview(@RequestParam String datasetName, @RequestParam(defaultValue = "") String filter,
                                  @RequestParam(required = false) Property property, @RequestParam(defaultValue = "0") int offset) {
        if (offset < 0) throw new IllegalArgumentException("Invalid offset.");
        return service.overview(datasetName, parse(filter), property, offset);
    }

    @GetMapping("/rules")
    public List<Saved> list(@RequestParam String datasetName) {
        return service.list(datasetName);
    }

    @PostMapping("/rules")
    @ResponseStatus(HttpStatus.CREATED)
    public Saved save(@RequestParam String datasetName, @RequestBody ConflictRule rule) {
        return service.save(datasetName, rule);
    }

    @DeleteMapping("/rules/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestParam String datasetName, @PathVariable UUID id) {
        service.delete(datasetName, id);
    }

    @PostMapping("/preview")
    public Preview preview(@RequestParam String datasetName, @RequestParam(defaultValue = "") String filter,
                           @RequestBody List<ConflictRule> rules) {
        return service.preview(datasetName, parse(filter), rules);
    }

    @PostMapping("/apply")
    public Preview apply(@RequestParam String datasetName, @RequestParam(defaultValue = "") String filter,
                         @RequestParam String revision, @RequestBody List<ConflictRule> rules) {
        return service.apply(datasetName, parse(filter), rules, revision);
    }

    private FilterCriteria<CharacterisationResult> parse(String filter) {
        try {
            return new CriteriaParser().parse(filter);
        } catch (ParseException | RuntimeException e) {
            throw new IllegalArgumentException("Check the active filter.");
        }
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public String invalid(IllegalArgumentException e) {
        return e.getMessage();
    }

    @ExceptionHandler(IllegalStateException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public String stale(IllegalStateException e) {
        return e.getMessage();
    }
}
