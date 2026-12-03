# Chinese calendar, BaZi, Ziwei and time engine

Implemented 2026-12-03. All calculation and display happen in the browser. Results are plain serializable objects; no remote interpretation service receives birth data.

## Public interfaces

- `src/components/ChineseTools.tsx`: default `ChineseTools({ tool, onSave })`, where tool is `calendar`, `bazi` or `ziwei`; save receives `(title: string, data: unknown)`.
- `src/components/TimeTools.tsx`: default `TimeTools({ tool, onSave })` for `time`, plus reusable `TimeSettingsFields` and `DEFAULT_TIME_SETTINGS`.
- `src/engine/chinese.ts`: `calculateCalendar(ChineseInput | LunarCalendarInput)`, `calculateBazi(BaziInput)`, `calculateZiwei(ZiweiInput)`, `getChineseTimeIndex(time)`, `analyzeBaziModel(...)`, typed result interfaces, `DEFAULT_ZIWEI_MUTAGENS` and `CHINESE_SOURCES`.
- `src/engine/time.ts`: `resolveZonedDateTime(ZonedTimeInput)`, `calculateTime(TimeInput)`, `precessJ2000(raHours, decDegrees, utcIso)`, `normalizeChartTime(input, settings)` and typed interfaces.

The existing two-field `{ date, time }` calendar input and BaZi/Ziwei inputs remain valid. Optional correction metadata is attached by the UI as `timeContext`; its original input, settings, UTC instant, corrected clocks and calculation details are included when saving. Any form edit clears the previous result, including its save action, so it cannot be mistaken for newly entered data.

All three Chinese result families include serializable `provenance`: schema version 1, rule version `arcanaverse-chinese-2026-12-03`, pinned engine versions, primary-source URLs and source-checked date. This metadata is deterministic and saved with the result. Ziwei also saves a copied complete four-transformation table; lunar-to-Gregorian conversion saves the original `lunarInput` alongside the resolved Gregorian `input`.

## Time conventions and boundaries

Supported public input dates are Gregorian **1901-01-01 through 2099-12-31**, using exact `YYYY-MM-DD` and `HH:mm`. Invalid dates are rejected rather than rolling into another month. Default Chinese tools accept an already converted fixed UTC+08:00 standard clock; they do not reinterpret it using the computer's local timezone.

Optional time correction accepts an IANA timezone and east-positive longitude. `Intl.DateTimeFormat` supplies the runtime's IANA/ICU historical rules, including historical DST. Offset candidates surrounding the input are round-tripped against the local clock. A nonexistent local time throws; a duplicated local time throws unless the caller explicitly chooses `earlier` or `later`. The actual offset and both possible UTC instants are recorded. An explicit earlier/later preference only matters when ambiguity occurs. Timezone data may differ between runtime versions; historical civil records and timezone-boundary locations still require independent confirmation.

Solar clocks are calculated from the same UTC instant:

1. Local mean solar time = UTC + longitude × 4 minutes.
2. Apparent solar time = mean solar time + equation of time (apparent minus mean).
3. Equation of time = wrapped difference of `12h + Greenwich apparent sidereal time − geocentric apparent Sun RA − UTC clock hours`.

Astronomy Engine 2.1.19 supplies `GeoVector(Sun, ..., true)`, `Rotation_EQJ_EQD`, `EquatorFromVector` and `SiderealTime`. This is a real apparent-Sun calculation, not a daily correction lookup or fixed longitude-only approximation. UTC approximates UT1; no live Earth-orientation or leap-second table is fetched. Displayed seconds are numeric display precision, not a sub-second accuracy promise. The Chinese adapter truncates corrected seconds to a minute and records the full calculated clock.

Calendar conversion uses the instant's UTC+08:00 date. **BaZi keeps year/month pillars and luck-start calculations at the physical UTC+08:00 instant**, and applies the selected solar clock only to day/hour pillars. This prevents a longitude correction from incorrectly moving the birth across a Li Chun or monthly-term instant. Ten gods and growth stages of the physical year/month branches are recomputed relative to the corrected day master. This mixed-reference convention is explicit and test-covered; other schools may use different conventions.

Ziwei passes the selected clock's date and shichen to its traditional date-based algorithm. Crossing midnight can change the lunar date. Minutes choose a shichen only; iztro's Li Chun option is subject to its own time-index resolution. Ziwei transit observation is the selected date at noon. The observation date is treated in the chart's chosen clock convention, not separately converted from a second location.

JD = Unix UTC milliseconds / 86400000 + 2440587.5. In the calendar engine it is equivalent to the library's civil JD minus 8/24. The 2000-01-01 12:00 UTC value is 2451545.0. Strict astronomical J2000 is TT; the UI calls this a UTC-noon comparison and does not pretend UTC is TT. `SunPosition` gives geocentric apparent ecliptic longitude of date. `precessJ2000` rotates a J2000 mean-equator unit vector into the date's true equator with precession **and nutation**, not precession alone; it excludes stellar proper motion, parallax and radial velocity.

## Calendar and four pillars

Pinned engine: **lunar-typescript 1.8.7**. Calendar output contains lunar year/month/day (negative month signifies leap month), lunar date text, weekday, lunar-year and exact Li Chun-year ganzhi separately, month/day/hour ganzhi, lunar zodiac, active and next solar terms, 24 current Gregorian-year term instants, festivals and UTC JD.

The calendar form supports both Gregorian → lunar and lunar → Gregorian. Reverse input is `{ calendarType: 'lunar', year, month, day, isLeapMonth, time }`, where month is 1–12 and leap status is separate. `LunarMonth.fromYm` validates the actual signed month and its 29/30-day length before `Lunar.fromYmdHms(...).getSolar()` converts it. Nonexistent leap months and excess days throw useful errors rather than rolling forward. Lunar years 1900–2099 are accepted only when the resolved Gregorian date is within 1901–2099; the lunar 1900 tail is necessary to cover early Gregorian 1901. Reverse conversion uses UTC+08:00 standard calendar days and clocks. The optional civil-time correction controls apply to Gregorian input only.

Solar-term aliases in the library's extended cross-year table are normalized and filtered to the requested Gregorian year before sorting. Term dates are UTC+08:00. Calendar day ganzhi is midnight-based, while hour ganzhi follows the library's late-zi hour-stem convention.

BaZi output includes four pillars, visible stem ten god, all hidden stems and ten gods, nayin, twelve-stage growth labels and void branches. Year switches at exact Li Chun and month at the twelve `jie` instants. Day `sect=1` switches at 23:00; `sect=2` switches at midnight. Both library sects derive the 23:00 hour stem from the following day's stem; the UI states this explicitly. Defaults: day sect 2 and luck sect 2.

Luck direction follows traditional year-stem polarity and the male/female parameter. Sect 1 converts day and shichen differences at 3 days/year, 4 months/day, 10 days/shichen. Sect 2 uses 4320 minutes/year, 360/month, 12/day, 1 minute/2 hours. Returned tables contain eight actual ten-year luck periods, ten annual entries per period and twelve monthly ganzhi entries per year; the pre-luck childhood period is not represented as a full decade. Annual and monthly ages are the library's nominal-year labels, not precise birthday age. Monthly entries are solar-term months beginning at Li Chun, not Gregorian or lunar months. Decade labels may extend beyond 2099 as arithmetic ganzhi progression; this does not expand the public calendar input validation range.

Visible-element counts always total eight: four stems and the principal element of each branch. They are **not strength**. Relations include stem five combinations, four stem clashes, branch six combinations/clashes/harms, zi-mao punishment, four self-punishments, complete triads/meetings and complete three-punishment sets. Half combinations and directed two-member variants of three-punishments are not inferred. A structural match never asserts transformation or favorable/unfavorable events.

## Explicit optional educational analysis

Default `analysisMode='none'` returns no strength/pattern/useful-element interpretation. Users may select **“月令权重教学模型 v1 · 扶抑视角”**. This is an exposed educational scoring convention, not a single canonical school or an empirically calibrated model.

- Each visible stem weighs 1. A branch allocates 1 among its library-ordered hidden stems: `[1]`, `[0.7,0.3]` or `[0.6,0.3,0.1]`.
- Month branch selects spring wood, summer fire, autumn metal, winter water, or four-season earth. Seasonal factors are wang 1.6, xiang 1.3, xiu 1.0, qiu 0.7 and si 0.5 based on five-element generation/control.
- Supporting weight is the day-master element plus the element generating it. Support / total ≥0.60 is “偏强候选”, ≤0.40 “偏弱候选”, otherwise an intermediate range.
- A strong candidate lists output, wealth and controlling elements as conditional balance candidates; a weak candidate lists resource and peer elements. These are not ordered priorities or settled useful gods.
- `destabilizingCandidates` lists the opposing direction only outside the neutral band: peer/resource for a strong candidate, or output/wealth/controlling elements for a weak candidate. UI labels these as conditional 忌向待审项 because adding their weight moves this particular numeric score farther from the central band; it never asserts that an element is certainly unfavorable. Neutral scores return empty arrays on both sides.
- Month principal-hidden-stem ten god produces a pattern candidate only if that exact stem is exposed outside the day stem. Peer/rob-wealth cases instead request separate jianlu/month-blade verification. This is not a claim of completed pattern formation or quality.

The traditional principle is separately attributed to the primary text of [《滴天髓·体用》](https://zh.wikisource.org/wiki/滴天髓), whose “扶之抑之得其宜” passage was checked on 2026-12-03. This supplies a qualitative reference only. None of the hidden-stem weights, seasonal factors or 60%/40% thresholds is attributed to the historical text; those are the tool's disclosed teaching conventions. `principleSource` stores this distinction with the result.

All weights, support evidence, thresholds, pattern evidence and exclusions appear in results. Exclusions include seasonal day-by-day command, root distances, successful transformations, following/special patterns, temperature/moisture and climate adjustment. Four-season earth-month treatment is deliberately simplified. No health, financial, relationship or career predictions are generated.

## Ziwei

Pinned engine: **iztro 2.6.5**, through per-chart `withOptions` to prevent global config leakage. Configurable: default/common or Zhongzhou star algorithm, late-zi current/forward, lunar-new-year or Li Chun year boundary, split/unsplit leap month, and default/custom four-transformation table. Defaults are common algorithm, forward late-zi, lunar-new-year boundary, split leap month and iztro's explicit default transformation table. Only the heavenly chart is presented. Brightness uses the library's internal table.

The 10×4 transformation editor uses the order 禄、权、科、忌 and requires four distinct supported stars in every heavenly-stem row. `mutagenPreset='custom'` requires the full `mutagenTable`; the exact copied table is passed into iztro for natal and transit transformations. Star algorithm and transformation table are independent controls: selecting Zhongzhou does not silently substitute an invented “Zhongzhou table”. A custom table is labeled user-defined without claiming a school name.

Shichen index: 0=00:00–00:59, 1=01:00–02:59, ..., 11=21:00–22:59, 12=23:00–23:59. Split leap month uses day 15 inclusive in the current month, remaining days in the following month. Result contains 12 palaces, all major/minor/decorative stars, brightness labels, natal transformations, body/origin palace flags, decadal intervals, small-limit ages and twelve-deity labels; it also contains ordered 12-decadal data and selected-date decadal/year/month/day/noon-hour transformations. Before the first decade, the UI labels **童限 / 未起大限** rather than presenting a library fallback as an active decade. Transit date must be on/after birth and within 119 Gregorian years of birth.

`flyingTransforms` contains 48 actual palace-stem paths, four for each of the twelve palaces. Each record stores source palace/index/stem, transformation, star and its actual target palace/index/branch, plus `isSelf` when source equals destination. The selected source highlights the four target locations on the board using ←禄/权/科/忌 or 自 markers. Trace cards list each source → star transformation → destination, and clicking a destination continues from that palace. These are table mappings, not assertions of events or automatic interpretations of flying schools.

The desktop chart is a 4×4 palace board; mobile uses readable palace cards. Selected palaces show complete star details. Stars are traditional symbolic entries, not measured locations of namesake astronomical objects. “庙旺陷” and transformations are labels from the chosen table.

## Verification and primary sources

`npx vitest run src/engine/chinese.test.ts src/engine/time.test.ts` currently checks 54 cases, including bidirectional calendar anchors, the 2023 leap second month, invalid leap/month-length/range inputs, UTC JD, exact Li Chun boundary, late-zi sect selection, luck direction/structure, serialized provenance, shichen boundaries, 12 unique palaces/14 principal stars/four transformations, all 48 palace-flying paths, the literal 甲 transformation rule, custom-table propagation/isolation/duplicate rejection, infant pre-decade treatment, DST skipped/duplicated times, historical China DST, fractional-offset zones, true-solar sign and approximate extrema, equinox longitude and 2050 coordinate rotation. Conditional analysis tests exercise seasonal sensitivity independently from raw eight-character counts. TypeScript compilation was also run.

Primary references checked on 2026-12-03:

Persistent browser coverage in `tests/chinese-advanced.spec.ts` passes four flows in both configured desktop and mobile projects (8 cases): reverse lunar conversion plus invalid leap/day validation; a DST repeated hour requiring an explicit choice and yielding distinct UTC instants; opt-in conditional 喜忌 analysis with saved model/source/version data; and a custom Ziwei transformation table with displayed palace paths and persisted full 48-path snapshot.

- [Hong Kong Observatory conversion tables](https://www.hko.gov.hk/en/gts/time/conversion.htm), [2024 text calendar](https://www.hko.gov.hk/en/gts/time/calendar/text/files/T2024e.txt), [2023 text calendar](https://www.hko.gov.hk/en/gts/time/calendar/text/files/T2023e.txt), [2024 PDF](https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/2024e.pdf). Verified Feb 10, 2024 as lunar month 1 day 1 and Mar 22, 2023 as the repeated second-month start.
- [lunar API](https://6tail.cn/calendar/api.html), [BaZi/day-boundary/luck conventions](https://6tail.cn/calendar/lunar.bazi.html), [solar-term extended table](https://6tail.cn/calendar/lunar.jieqi.html), [Julian day API](https://6tail.cn/calendar/solar.jd.html), and pinned package source/typings. The package's 1986-05-29 example provides an independent documented ganzhi fixture.
- [Official iztro repository](https://github.com/SylarLong/iztro), [official configuration types](https://github.com/SylarLong/iztro/blob/main/src/data/types/astro.ts), pinned `lib/data/types/astro.d.ts`, `lib/data/heavenlyStems.js`, `lib/astro/config.js`, `lib/utils/date.js`. The installed table records 庚 transformations as 太阳禄、武曲权、太阴科、天同忌; the test uses this literal rule plus independently counted lunar-month/shichen palace placement.
- [Official Astronomy Engine JS documentation](https://github.com/cosinekitty/astronomy/tree/master/source/js), pinned declarations/source for the used functions, [NOAA solar-calculation explanation](https://gml.noaa.gov/grad/solcalc/calcdetails.html), [IANA Time Zone Database](https://www.iana.org/time-zones).

The web search tool returned empty results in this session. Public primary pages were retrieved successfully via HTTPS using the system request tool, except `docs.iztro.com` returned HTTP 403. The old `ziwei.pro/posts/config-n-plugin.html` redirected to a commercial homepage; it was intentionally replaced with the official repository source link. No unsupported claim of successful remote documentation verification is made for the blocked page.
