/**
 * The `scope` of a `repo.secrets.sync` entry whose keys become CircleCI project environment variables (#3160). It is
 * not a GitHub scope, so `parseScope` does not take it: whoever reads the entries for GitHub leaves these out.
 */
export const CIRCLECI_SCOPE = "circleci";
