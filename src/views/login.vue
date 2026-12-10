<template>
  <CinemaLandingStage :default-open="true" :default-mode="initialMode" :redirect-path="redirect" />
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import CinemaLandingStage from '@/components/Landing/CinemaLandingStage.vue';

const router = useRouter();
const redirect = ref('/mkt-workbench/home');
const initialMode = ref<'login' | 'register'>('login');

watch(
  () => router.currentRoute.value,
  (newRoute: any) => {
    const raw = newRoute.query?.redirect;
    redirect.value = typeof raw === 'string' && raw ? decodeURIComponent(raw) : '/mkt-workbench/home';
    initialMode.value = newRoute.query?.tab === 'register' ? 'register' : 'login';
  },
  { immediate: true }
);
</script>
