/**
 * The runs `.github/workflows/platform.notifications.yml` watches (#1579): a failed one on `alpha` or `main` reaches
 * #alerts, and a deploy reaches #deploys. A curated list, not every task: the lint runs a pull request already shows
 * would only add noise on a push. `deploy-sentinel` and the other deploys are in it because their workflows belong to
 * a package's own config, which the generator cannot see. Names are workflow `name:` values, which are task ids.
 * `holocron doctor notifications` fails on a name that is no task id.
 */
export default [
	"test:unit",
	"typecheck",
	"lint:code",
	"lint:data",
	"lint:unused",
	"scan:secrets",
	"scan:code",
	"build",
	"measure:bundle",
	"release",
	"deploy-preview",
	"check-preview",
	"sync-templates",
	"check-notify",
	"label",
	"greet",
	"update-deps",
	"publish-wiki",
	"deploy-docs",
	"check-tokens",
	"doctor-tokens",
	"deploy",
	"deploy-components",
	"preview",
	"deploy-sentinel",
	"switch-circleci",
	"sync-specs",
	"reconcile-projects",
	"reconcile-ci",
	"sync-incidents",
	"open-incident",
	"sync-issues",
	"remind-doctor",
	"measure:docs",
	"validate:deps",
	"validate:generated",
];
