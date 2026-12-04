<template>
  <Layout>
    <div class="plugins-overview">
      <h1>{{ $page.maintainers.label }}</h1>
      <p>{{ $page.maintainers.name }}</p>
      <p>{{ $page.maintainers.url }}</p>
    </div>
  </Layout>
</template>

<script>
import { seoMeta } from "../seo";

export default {
  metaInfo() {
    return seoMeta({
      title: this.$page.maintainers.name,
      description: `Meltano Hub plugins maintained by ${this.$page.maintainers.label}.`,
      path: this.$route.path,
    });
  },
  name: "MaintainersTemplate",
};
</script>
<page-query>
query Maintainers($path: String!) {
  maintainers: maintainers(path: $path) {
    name
    label
    url
  }
}
</page-query>
<style></style>
