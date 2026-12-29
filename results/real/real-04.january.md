## Summary

Moves trailing blank lines out of indented code and HTML tokens and into their own `space` token, which makes `raw` more accurate. The tokenizing looks right, but it has two side effects on output that need sorting out first.

## Issues

- **HTML blocks lose the whitespace between them when rendered.** `html` renders `text` directly and the default `space` renderer outputs nothing, so the newlines after an HTML block now disappear from the output. For example:

  ```md
  <img src="a.png">

  <img src="b.png">
  ```

  This used to keep a line break between the images and now renders `<img src="a.png"><img src="b.png">`, which removes the visible gap between inline elements. Keeping one trailing newline in the token's `text` would avoid it. Whitespace-insensitive spec comparisons won't catch this, so it needs an exact-output test.

- **Indented code `text` can now end in a newline.** `trimTrailingBlankLines` leaves a single trailing newline alone, and the old `rtrim(text, '\n')` is gone. For `    code\nnext`, `text` goes from `code` to `code\n`. The default renderer hides this, but custom renderers, highlighters and anything reading tokens will see it. Keeping the `rtrim` on `text` in the non-pedantic branch restores the old value.

## Suggestions

- Add a lexer test for indented code followed by exactly one newline. The new tests only cover several blank lines, so they miss the second issue.
