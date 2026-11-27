# Research notes

The offers embedded in `app/data.js` preserve the factual transcription ledger from live requests made on 2026-11-27, all after `2026-11-27T00:42:00Z`. Each retained price pair is traceable to a current store page or a roundup first published today. Full third-party articles and product photos are deliberately not redistributed.

The Guardian source was fetched with `curl -L` and returned HTTP 200. Its structured publication timestamp is `2026-11-27T05:01:54Z`; modification timestamp is `2026-11-27T05:48:37Z`. The retained check is `2026-11-27T08:09:42Z`. The direct Dell and Therabody requests also returned HTTP 200. The source registry in `app/data.js` retains SHA-256 hashes of those response bodies.

Reference-price subtleties are not hidden. For example, Amazon and Target give AirPods different reference prices; the Prime-only robe offer requires membership; the $3 cleaning paste saves only $3 despite its 50% badge. Nine source-listed products have two store offers. Comparisons are scoped to these offers, not the whole market.

Rejected research included rolling roundups originally published before today, including a Tom’s Guide article updated today; pages without a readable price pair; and a pillow-spray pair whose store links named different sizes/formulas. An initially researched Beats pair was removed with the older rolling source rather than use a higher price as an unqualified record-low claim.

Some exploratory requests failed: an initial Tom’s Guide route and two news URLs returned 404; Yahoo and Benzinga returned 403; Brooks returned 403; an Amazon product probe returned 503; Walmart served an automated-traffic challenge. None of those responses is retained as evidence for an offer. Amazon offers in the site cite the Guardian, not a successful direct store-price check.

All artwork and shopper-facing descriptions were authored for Cutline. The supplied starter’s deal data, layout code, images, and screenshots were not used.
