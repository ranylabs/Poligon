# Open-source options for Poligon

These are researched follow-up options, not dependencies added by this change.

| Project | Useful addition | Integration notes |
| --- | --- | --- |
| [Leaflet-Geoman](https://github.com/geoman-io/leaflet-geoman) | Draw and edit polygon/route vertices directly on the map; snapping while editing | Start with the free core. Keep Poligon object identity, saving, grouped drift and editor state as the source of truth. Advanced features marked Pro require separate licensing. |
| [leaflet-gpx](https://github.com/mpetazzoni/leaflet-gpx) | Import GPS tracks and waypoints, inspect recorded track distances/times | BSD-2-Clause. Convert imported geometry into existing Poligon objects rather than an unmanaged layer. Preserve explicit user choice about timestamps and track simplification. |
| [Leaflet Control Geocoder](https://github.com/perliedman/leaflet-control-geocoder) | Find ports, towns and named places | BSD-2-Clause. Supports multiple providers; select a provider and comply with its usage limits. Keep coordinate paste as the precise-input path. |

Suggested order: GPX import, then place search, then direct geometry editing after reviewing how it interacts with the existing editor.

## Depth service used now

- [EMODnet Bathymetry REST documentation](https://rest.emodnet-bathymetry.eu/)
- [Official EMODnet service documentation](https://emodnet.ec.europa.eu/en/emodnet-web-service-documentation)
- [EMODnet free-access FAQ](https://emodnet.ec.europa.eu/en/frequently-asked-questions-faq)
- Point endpoint: `/depth_sample?geom=POINT(longitude latitude)`.
- The currently observed endpoint returns signed `avg` elevations: a Mediterranean test point returned approximately -1294 m and a Jerusalem test point returned approximately +771 m. Historical documentation examples use a different sign, so parsing is covered by regression tests and should be rechecked if the upstream product changes.
- Display values as approximate model samples relative to sea level, not real-time water-column soundings. Missing values are not treated as zero.
- No API key is required. Cache repeat samples in memory and issue requests only on an explicit click.
