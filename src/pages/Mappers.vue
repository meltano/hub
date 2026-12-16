<template>
  <Layout>
    <div class="plugins-overview w-full max-w-7xl mx-auto">
      <h1 class="text-3xl md:text-5xl pb-4 pt-8 font-bold font-pjs text-purple">Mappers</h1>
      <div class="max-w-3xl mx-auto">
        <p>Meltano mapper plugins allow you to transform data between extractors and loaders.</p>
      </div>
      <div
        class="grid grid-cols-2 md:grid-cols-4 rounded-lg p-4 mt-4 md:m-4 gap-4 w-full place-items-stretch"
        role="list"
      >
        <div
          v-for="edge in $page.allPlugins.edges"
          :key="edge.node.id"
          class="rounded-md text-slate-800 h-48 hover:bg-white bg-white-07 p-2 md:p-4 overflow-hidden border border-purple/10"
        >
          <g-link
            class="grid grid-rows-6 align-self-center place-items-center h-40 w-full"
            :to="edge.node.path.split('--')[0].replace(/\/?$/, '/')"
          >
            <div class="grid place-self-center row-span-4 h-24 w-full bg-white">
              <g-image
                v-if="edge.node.logo_url"
                :alt="`${edge.node.label} logo`"
                :src="
                  require(`!!assets-loader?width=175&height=80&fit=inside!@logos/${edge.node.logo_url.replace(
                    '/assets/logos/',
                    ''
                  )}`)
                "
                class="place-self-center"
              />
            </div>
            <div class="grid content-end row-span-5 self-stretch">
              <p class="font-bold underline text-xs lg:text-md justify-self-center text-clip">
                {{ edge.node.label }}
              </p>
            </div>
          </g-link>
        </div>
        <Pager
          :info="$page.allPlugins.pageInfo"
          class="pager-container text-black m-4 col-span-2 md:col-span-4 mx-auto"
          linkClass="pager-container__link p-2 hover:text-sky-300"
          activeLinkClass="bg-sky-300 rounded-lg"
        />
      </div>
    </div>
  </Layout>
</template>

<script>
import { Pager } from "gridsome";
import { seoMeta } from "../seo";

export default {
  metaInfo() {
    return seoMeta({
      title: "Mappers: Transform Data In Flight",
      description:
        "Browse Meltano mapper plugins that rename, filter, hash and transform data in flight between extractors and loaders, before it reaches your warehouse.",
      path: this.$route.path,
    });
  },
  name: "MappersPage",
  components: {
    Pager,
  },
};
</script>

<page-query lang="graphql">
query ($page: Int) {
  allPlugins(
    perPage: 100
    page: $page
    sortBy: "label_lowercase"
    order: ASC
    filter: { isDefault: { eq: true }, pluginType: { eq: "mapper" }, hidden: { ne: true } }
  ) @paginate {
    pageInfo {
      totalPages
      currentPage
    }
    edges {
      node {
        id
        description
        path
        label
        name
        pluginType
        logo_url
        namespace
        variant
        pip_url
        repo
        maintenance_status
        keywords
      }
    }
  }
}
</page-query>

<style lang="scss"></style>
