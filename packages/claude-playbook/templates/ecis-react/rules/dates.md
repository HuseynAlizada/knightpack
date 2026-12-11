# Dates

## Rule of thumb

**Display ≠ storage.** Users see `DD/MM/YYYY` (inputs show `DD-MM-YYYY`); form state and API
payloads stay `YYYY-MM-DD`
(pickers without `useFormattedValue` keep storing ISO strings). Never change a form value's format
to match what is shown — validators compare date strings lexically and `dayjs(str)` is called
without a format in many places.

## Formats

All formats live in the `DATE_FORMAT` object (`~/packages/core/constants/Date.ts`, re-exported from
`~/packages/core`) — use `DATE_FORMAT.DISPLAY`, never a pattern string.

| Where                                              | Constant                                             | Example            |
| -------------------------------------------------- | ---------------------------------------------------- | ------------------ |
| Form value / API payload                           | `DATE_FORMAT.API` (`YYYY-MM-DD`)                     | `2026-10-05`       |
| Shown date (details, preview, tables, cards)       | `DATE_FORMAT.DISPLAY` (`DD/MM/YYYY`)                 | `05/10/2026`       |
| Date inputs (DatePicker, DateRangePicker)          | `DATE_FORMAT.INPUT` (`DD-MM-YYYY`)                   | `05-10-2026`       |
| Shown date-time (everywhere, incl. DMS/VMS tables) | `DATE_FORMAT.DISPLAY_WITH_TIME` (`DD/MM/YYYY HH:mm`) | `30/09/2026 10:00` |
| List tables / cards with a month name              | `formatDisplayDateWithMonth` (`AZ_MONTHS_SHORT`)     | `05 Okt 2026`      |
| Picker placeholder                                 | `DEFAULT_DATE_PLACEHOLDER` (`GG-AA-İİİİ`)            | —                  |

To change the format everywhere, change the value in `DATE_FORMAT`. To change a single screen, add a
key to `DATE_FORMAT` and pass it as the helper's `format` argument — don't hardcode a pattern string
at the call site.

## Helpers (`~/packages/core`)

| Helper                                  | Default output               | Notes                           |
| --------------------------------------- | ---------------------------- | ------------------------------- |
| `formatDisplayDate(value, format?)`     | `05/10/2026`                 | `null` when empty               |
| `formatDisplayDateTime(value, format?)` | `30/09/2026 10:00`           | `null` when empty               |
| `formatDisplayDateWithMonth(value)`     | `05 Okt 2026`                | use in list tables              |
| `formatIfDate(value)`                   | formats only if it is a date | for mixed-value loops (lookups) |
| `isIsoDateString(value)`                | `boolean`                    | `YYYY-MM-DD…` check             |

All of them only touch values starting with `YYYY-MM-DD`; anything else (`"2015"`, `"10.10.2025"`)
is returned unchanged, so they are safe on year/duration fields.

- **Do not** use `formatDate(...)` from `everyday-helper` for display — `DD MMM YYYY` hardcodes
  `en-GB` (prints `Oct`) and the other `DateFormats` are the old dotted/slashed patterns.
- **Do not** render a backend date raw (`toStr(x.someDate)`, `formatFieldValue({ value: date })`,
  `value={x.lastMeetDate}`) — wrap it: `formatFieldValue({ value: formatDisplayDate(date) })`.
- Detail-page rows (`PrisonerVerdictInfo.const.ts`) use `transform: formatDisplayDate`; both
  `VerdictInfoList` and `VerdictInfoCard` honour `transform`, and the copy button copies the
  displayed value.

## DatePicker (`~/packages/ui-kit`)

Defaults already match the rules above — pass nothing extra in the normal case:

```tsx
<DatePicker useFormattedValue control={control} name={Fields.VERDICT_DATE} />
```

- `format` — input format (default `DATE_FORMAT.INPUT`, `DD-MM-YYYY`)
- `valueFormat` — stored/sent format when `useFormattedValue` (default `DATE_FORMAT.API`)
- `placeholder` — default `GG-AA-İİİİ`
- `hasInputMask` — default `true`: typed input is auto-formatted (`20 1- 2026` → `20-01-2026`)
  by `maskDisplayDateInput`. antd's own `type: 'mask'` is **not** used — it shows the English
  `DD-MM-YYYY` template on focus and treats a space as `0`.
- `isTransparent` / `showLeftIcon` are unchanged.

`DateRangePicker` filters pass `format={DATE_FORMAT.INPUT}`; their payload stays `YYYY-MM-DD`.

Don't pass `format={DateFormats.YYYY_MM_DD_WITH_HYPEN}` or a `YYYY-MM-DD` placeholder anymore.
