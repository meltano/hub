// Server API makes it possible to hook into various parts of Gridsome
// on server-side and add custom data to the GraphQL data layer.
// Learn more: https://gridsome.org/docs/server-api/

// Changes here require a server restart.
// To restart press CTRL + C in terminal and run `gridsome develop`

const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");
const marked = require("marked");
const buildJSONApi = require("./src/api/plugins");

const dataRoot = "_data/";

const defaultVariantData = yaml.load(
  fs.readFileSync(path.join(dataRoot, "default_variants.yml"))
);

const pluginMetricsData = yaml.load(
  fs.readFileSync(path.join(dataRoot, "variant_metrics.yml"))
).metrics;

const readMaintainers = yaml.load(
  fs.readFileSync(path.join(dataRoot, "maintainers.yml"))
);

const readAirbyteMap = yaml.load(
  fs.readFileSync(path.join(dataRoot, "singer_airbyte_map.yml"))
);

const pluginTypeSingulars = {
  extractors: "extractor",
  loaders: "loader",
  mappers: "mapper",
  transforms: "transform",
  transformers: "transformer",
  orchestrators: "orchestrator",
  utilities: "utility",
  files: "file",
};

function renderDefinition(definition) {
  let rendered = marked.marked(definition);
  rendered = rendered.replace(/<p>|<\/p>/gi, "");
  return ` ${rendered.charAt(0).toLowerCase()}${rendered.slice(1)}`;
}

function renderNextSteps(nextSteps) {
  const rendered = marked.marked(nextSteps);
  return rendered.replace(
    /<pre>/gi,
    '<pre class="prose language-bash rounded-md"'
  );
}
function renderMarkdownSections(pluginData) {
  return {
    ...pluginData,
    // Common
    settings:
      pluginData.settings &&
      pluginData.settings.map((setting) => ({
        ...setting,
        description_rendered:
          setting.description && marked.marked(setting.description),
      })),
    // Rare
    definition_rendered: pluginData.definition
      ? renderDefinition(pluginData.definition)
      : undefined,
    settings_preamble_rendered: pluginData.settings_preamble
      ? marked.marked(pluginData.settings_preamble)
      : undefined,
    usage_rendered: pluginData.usage
      ? marked.marked(pluginData.usage)
      : undefined,
    prereq_rendered: pluginData.prereq
      ? marked.marked(pluginData.prereq)
      : undefined,
    next_steps_rendered: pluginData.next_steps
      ? renderNextSteps(pluginData.next_steps)
      : undefined,
  };
}

function addLowercaseLabel(pluginData) {
  return {
    ...pluginData,
    label_lowercase: pluginData.label
      ? pluginData.label.toLowerCase()
      : undefined,
  };
}
function addCommandNames(pluginData) {
  if (!pluginData.commands) {
    return;
  }
  Object.keys(pluginData.commands).forEach((commandName) => {
    const command = pluginData.commands[commandName];
    command.name = commandName;
  });
}

function buildData(dataPath, collections) {
  const currentCollection = dataPath;
  let collectionFolder = fs.readdirSync(dataPath);
  collectionFolder = collectionFolder.filter(
    (item) => !/(^|\/)\.[^/.]/g.test(item)
  );
  collectionFolder.forEach((folder) => {
    const currentFolder = folder;
    const subfolderPlugins = fs.readdirSync(`${currentCollection}/${folder}`);
    subfolderPlugins.forEach((plugin) => {
      const fileContents = fs.readFileSync(
        `${currentCollection}/${currentFolder}/${plugin}`
      );
      let readPlugin = yaml.load(fileContents);
      readPlugin = renderMarkdownSections(addLowercaseLabel(readPlugin));
      addCommandNames(readPlugin);

      readPlugin.isDefault =
        defaultVariantData[path.basename(dataPath)][currentFolder] ===
        readPlugin.variant;
      readPlugin.pluginTypePlural = path.basename(dataPath);
      readPlugin.pluginType = pluginTypeSingulars[readPlugin.pluginTypePlural];

      // Need to stringify default setting values due to limited gql type system
      readPlugin.settings =
        readPlugin.settings &&
        readPlugin.settings.map((setting) => ({
          ...setting,
          value: (function parseValue(s) {
            if (s.value === undefined) {
              return undefined;
            }
            if (typeof s.value === "string") {
              return s.value;
            }
            return JSON.stringify(s.value);
          })(setting),
        }));

      // Include additional fields
      readPlugin.metrics = pluginMetricsData[readPlugin.repo];
      readPlugin.maintainer = readMaintainers[readPlugin.variant];
      readPlugin.airbyte_name =
        readAirbyteMap[path.basename(dataPath)]?.[currentFolder] ||
        `source-${currentFolder.split("tap-")[1]}` ||
        `source-${currentFolder.split("target-")[1]}`;

      // If there are commands, turn them into a more graphql-friendly array
      readPlugin.commands = readPlugin.commands
        ? Object.keys(readPlugin.commands).map((key) => ({
            ...readPlugin.commands[key],
            name: key,
          }))
        : undefined;

      // Make Meltano/Singer metadata a JSON string
      readPlugin.metadata = readPlugin.metadata
        ? JSON.stringify(readPlugin.metadata)
        : undefined;

      collections.forEach((collection) => {
        collection.addNode(readPlugin);
      });
    });
  });
}

function buildMaintainers(datapath, collection) {
  Object.keys(datapath).forEach((key) => {
    collection.addNode({
      name: datapath[key].name,
      label: datapath[key].label,
      url: datapath[key].url,
    });
  });
}

const SITE_URL = "https://hub.meltano.com";

function findIndexFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return findIndexFiles(entryPath);
    return entry.name === "index.html" ? [entryPath] : [];
  });
}

function buildSitemap(outputDir) {
  const urls = findIndexFiles(outputDir)
    .map((file) => {
      const relDir = path
        .relative(outputDir, path.dirname(file))
        .split(path.sep)
        .join("/");
      const url = `${SITE_URL}/${relDir ? `${relDir}/` : ""}`;
      const html = fs.readFileSync(file, "utf8");
      if (/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(html))
        return null;
      if (relDir === "404") return null;
      const canonicalTag = (html.match(/<link[^>]*rel="canonical"[^>]*>/i) ||
        [])[0];
      const canonical =
        canonicalTag && (canonicalTag.match(/href="([^"]+)"/i) || [])[1];
      // Skip duplicates (e.g. /extractors/tap-x--variant/ when /extractors/tap-x/ is canonical)
      if (canonical && canonical !== url) return null;
      return url;
    })
    .filter(Boolean)
    .sort();

  const body = urls.map((url) => `  <url><loc>${url}</loc></url>`).join("\n");
  fs.writeFileSync(
    path.join(outputDir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
  );
  // eslint-disable-next-line no-console
  console.log(`Wrote sitemap.xml with ${urls.length} URLs`);
}

module.exports = function main(api) {
  api.loadSource(async (actions) => {
    const pluginsCollection = actions.addCollection({
      typeName: "Plugins",
    });
    const extractorsCollection = actions.addCollection({
      typeName: "Extractors",
    });
    const loadersCollection = actions.addCollection({
      typeName: "Loaders",
    });
    const filesCollection = actions.addCollection({
      typeName: "Files",
    });
    const orchestratorsCollection = actions.addCollection({
      typeName: "Orchestrators",
    });
    const transformersCollection = actions.addCollection({
      typeName: "Transformers",
    });
    const transformsCollection = actions.addCollection({
      typeName: "Transforms",
    });
    const mappersCollection = actions.addCollection({
      typeName: "Mappers",
    });
    const utilitiesCollection = actions.addCollection({
      typeName: "Utilities",
    });
    const maintainersCollection = actions.addCollection({
      typeName: "Maintainers",
    });

    buildData(path.join(dataRoot, "meltano/extractors"), [
      extractorsCollection,
      pluginsCollection,
    ]);
    buildData(path.join(dataRoot, "meltano/loaders"), [
      loadersCollection,
      pluginsCollection,
    ]);
    buildData(path.join(dataRoot, "meltano/files"), [
      filesCollection,
      pluginsCollection,
    ]);
    buildData(path.join(dataRoot, "meltano/orchestrators"), [
      orchestratorsCollection,
      pluginsCollection,
    ]);
    buildData(path.join(dataRoot, "meltano/transformers"), [
      transformersCollection,
      pluginsCollection,
    ]);
    buildData(path.join(dataRoot, "meltano/transforms"), [
      transformsCollection,
      pluginsCollection,
    ]);
    buildData(path.join(dataRoot, "meltano/mappers"), [
      mappersCollection,
      pluginsCollection,
    ]);
    buildData(path.join(dataRoot, "meltano/utilities"), [
      utilitiesCollection,
      pluginsCollection,
    ]);
    buildMaintainers(readMaintainers, maintainersCollection);
  });

  // Create default variant pages
  api.createPages(async ({ createPage, graphql }) => {
    const defaultPlugins = await graphql(`
      {
        allPlugins(filter: { isDefault: { eq: true } }) {
          edges {
            node {
              id
              path
              name
              pluginType
            }
          }
        }
      }
    `);

    Object.keys(defaultPlugins.data).forEach((query) => {
      // For each default plugin we create an extra page one-level up
      defaultPlugins.data[query].edges.forEach(({ node }) => {
        createPage({
          // Remove the variant part of the path
          path: node.path.split("--")[0],
          // And send it to the same rendering template
          component: `./src/templates/Plugins.vue`,
          context: {
            id: node.id,
            path: node.path,
            name: node.name,
          },
        });
      });
    });
  });

  // Build JSON files to serve the static Meltano API
  buildJSONApi(api);

  // Write sitemap.xml listing every indexable, self-canonical page
  api.afterBuild(({ config }) => buildSitemap(config.outputDir));
};
