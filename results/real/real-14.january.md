### Summary

Tightens the `creditCard` prefix checks to the actual Mastercard (2221–2720) and JCB (3528–3589) ranges. The regexes are correct at both ends, card lengths are unchanged, and this looks ready to merge.

### Issues

None. The new rejected numbers all pass the Luhn check, so the tests really do exercise the prefix change.

### Suggestions

None.
