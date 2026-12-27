## Decisions

Vite erhält `base: './'`. Der Exporter löst Assetpfade mit `new URL(..., sourceUrl)` relativ zum dist-Index auf. Tests lesen den fertigen HTML-Build und prüfen CSS, JavaScript und Fontpfade ohne Browserpixeltests.

## Risks

Einige Browser unterscheiden zwischen `file:` und HTTP bei Modulskripten. Der eigenständige HTML-Export bleibt deshalb ein separater Buildschritt mit eingebetteten Assets.
