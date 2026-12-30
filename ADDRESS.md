# OPTIONAL Question: 🗺️ Address

There are a lot of places in our Angular application where we need to ask the user for a physical address such as this one:

*Example Address*

```javascript
123 Main St
New York, NY 18814
```

In order to add an address field to many parts of our application to minimize code duplication, you would:
- Build a reusable address form component
- Possibly use an API or library to help with address validation / autocomplete
- Properly organize address logic/formatting/validation
- Include tests, etc.

## We will use the address control like this

```javascript
export class AppComponent {

	mainForm = new FormGroup({
		accept: new FormControl(), // true; false;
		address: new FormControl()
 	})
    }
}


----app-component.html
<form [formGroup]="mainForm">
    <mat-checkbox [formControlName]="accept"></mat-checkbox>
    <app-address [formControlName]="address"></app-address>
</form>
```

## 🤔⁉️ Question

How will your component interact with parent form groups? How will it share data with them? Please include detailed information about this.

## 🫵 Write your answer here

### Component contract (CVA + Reactive Forms)

`<app-address>` would implement `ControlValueAccessor` (CVA) and be registered as a value accessor via `NG_VALUE_ACCESSOR` (or `provideValueAccessor` helper). This makes it a first-class form control that works with `formControlName`, `formControl`, and `ngModel` without the parent needing to know internal details.

- **Parent -> child (write):** Angular calls `writeValue(value)` when the parent sets/patches the control (`setValue`, `patchValue`, `reset`, initial form state). The component normalizes the incoming value into its internal form model (e.g., `{ line1, line2, city, state, postalCode, country }`) and updates the UI without emitting change events back upstream (`emitEvent: false`) to avoid loops.
- **Child -> parent (change):** When any internal field changes, the component composes a typed `AddressValue` and calls the registered `onChange` callback. This propagates the value into the parent `FormControl` (`mainForm.value.address` / `mainForm.get('address')?.value`) and marks it dirty as expected.
- **Touched state:** On blur of the address field/group, the component calls the registered `onTouched` callback so the parent control becomes touched (enabling `mat-error`/validation UX consistent with other controls).
- **Disabled state:** Angular calls `setDisabledState(isDisabled)`. The component enables/disables its internal `FormGroup` so `mainForm.disable()` / control disabling works transparently.

### Data shape and validation

- The control value would be a single typed object (`AddressValue | null`) rather than loose strings, keeping the parent API stable:
  `type AddressValue = { line1: string; line2?: string; city: string; state: string; postalCode: string; country: string; placeId?: string; formatted?: string; };`
- Internal structure would use a child `FormGroup` for the individual fields (line1, city, state, postalCode, etc.) to leverage Angular validators and status tracking per field.
- **Validation sharing:** implement `Validator` (or provide `NG_VALIDATORS`) so the component exposes its validity to the parent. `validate()` would return `null` when valid or structured errors (e.g., `{ addressInvalid: { postalCode: true } }`) when not. This means `mainForm.valid`, `mainForm.statusChanges`, and `mainForm.get('address')?.errors` reflect the address control automatically.
- For async validation (e.g., address verification API), implement `AsyncValidator`/`NG_ASYNC_VALIDATORS` and debounce requests; the parent sees `PENDING`/`INVALID` states normally.
- The component can also accept `@Input()`s for configuration (required fields, country restrictions, whether line2 is shown) but validation state is still surfaced through the form API, not ad-hoc outputs.

### Interaction patterns with parent form groups

- **Reactive forms (shown):** Parent binds with `formControlName="address"`; no custom wiring needed. The parent can `subscribe` to `valueChanges`/`statusChanges` on the control or form.
- **Nested FormGroup option:** For cases where the parent wants direct access to sub-fields, we could alternatively expose the component as a `FormGroupName` provider (`ControlContainer`), but for a reusable "single field" address control CVA is the better default because it encapsulates internal structure and keeps the parent schema simple (`address` is one control). Both patterns can be supported by separate modes if needed; I would default to CVA.
- **Programmatic updates:** `mainForm.patchValue({ address: { city: 'New York', state: 'NY', postalCode: '18814' } })` flows through `writeValue`. Partial values are merged safely with defaults.
- **Reset/initialization:** `reset()` propagates null/defaults and resets touched/dirty/pristine on the internal form to stay in sync with the parent.

### Autocomplete/validation integration (implementation detail)

- Use a provider-backed service (e.g., Google Places/USPS/internal API) behind an `AddressSuggestionService` interface injected via DI, so the component is testable and the provider is swappable.
- Autocomplete selection emits a normalized `AddressValue` through `onChange`; manual edits also emit normalized values.
- Formatting (display label like "123 Main St, New York, NY 18814") lives in a pure `formatAddress(address)` utility, not in the component, for reuse and easy unit testing.

### Testing

- **Unit tests (component):** CVA contract tests — `writeValue` populates fields, user input triggers `onChange` with expected object, blur triggers `onTouched`, `setDisabledState` disables inputs, validator returns expected errors for missing/invalid postal codes.
- **Integration tests (host form):** mount the component in a host with a `FormGroup` (as in the example) and assert `formControlName` binding, `patchValue`/`reset` behavior, validity propagation, and disabled propagation.
- **Service/util tests:** pure tests for `formatAddress`, parsing/normalization, and provider adapter mapping; mock HTTP for verification/autocomplete.

This keeps the address control encapsulated, reusable, and fully compatible with Angular form APIs while giving parent forms a single, typed, well-validated value.
