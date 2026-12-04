<template>
  <Layout>
    <div class="file-not-found">
      <h1 class="text-3xl md:text-5xl pb-4 pt-8 font-bold font-pjs text-purple">
        Whoops. Nothing to see here!
      </h1>
    </div>
  </Layout>
</template>

<script>
export default {
  name: "404Page",
};
</script>

<style>
.file-not-found {
  display: flex;
  align-content: center;
  flex: 1 1 auto;
  justify-content: center;
}
</style>
