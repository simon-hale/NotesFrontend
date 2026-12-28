<template>
  <div :class="['app-shell', { 'app-shell--reading': is_reading_route }]">
    <NavBar :class="{ 'notes-nav-in': navIntro }" />
    <div v-if="sessionHint" class="session-progress" aria-hidden="true">
      <span class="notes-busy-line"></span>
    </div>
    <main
      class="notes-view"
      :class="[phase, { 'notes-checking': checkingSession }]"
      :style="timeline"
      @animationend.self="end"
    >
      <router-view v-slot="{ Component }">
        <keep-alive include="ReadingPage">
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </main>
  </div>
</template>

<script>
import { computed, nextTick, onBeforeUnmount, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useStore } from 'vuex';
import { useViewMotion } from './utils/motion';
import NavBar from './components/NavBar.vue';
import { applyThemeToDocument } from './utils/theme';
import ElMessage from '@/utils/message';
import { useI18n } from 'vue-i18n';
import { BASE_URL } from "@/config";
import $ from 'jquery';
import { COMMON_HTTP_ERROR_KEY_MAP, getHttpErrorMessage } from '@/utils/http';
import { bindSession } from '@/utils/webSession';

export default {
  name: "App",
  components: {
    NavBar,
  },
  setup() {
    const store = useStore();
    const route = useRoute();
    const { t } = useI18n();
    const { navIntro, checkingSession, sessionHint, sessionReady, timeline, phase, end } = useViewMotion(route);
    const theme_state = computed(() => store.state.theme);
    const show_navbar = computed(() => store.state.navbar.show_navbar);
    const is_reading_route = computed(() => route.name === 'readingpage');

    const updateMessageViewportMetrics = () => {
      if (typeof window === 'undefined') return;

      const root = document.documentElement;
      const navbarFrame = document.querySelector('.navbar-frame');
      const contentAnchor = document.querySelector('.container.content-field, .container.auth-page');
      const anchor = navbarFrame || contentAnchor;
      const anchorRect = anchor?.getBoundingClientRect();
      const rightOffset = anchorRect ? Math.max(12, Math.round(window.innerWidth - anchorRect.right)) : 16;
      const topOffset = navbarFrame ? Math.max(16, Math.round(navbarFrame.getBoundingClientRect().bottom + 12)) : 16;

      root.style.setProperty('--app-message-right', `${rightOffset}px`);
      root.style.setProperty('--app-message-offset', `${topOffset}px`);
    };

    const scheduleMessageViewportMetrics = () => {
      if (typeof window === 'undefined') return;

      nextTick(() => {
        window.requestAnimationFrame(() => {
          updateMessageViewportMetrics();
        });
      });
    };

    const handleViewportChange = () => {
      updateMessageViewportMetrics();
    };

    watch(() => [theme_state.value.palette, theme_state.value.mode], ([palette, mode]) => {
      const root = document.documentElement;
      root.setAttribute('data-notes-theme-change', '');
      try {
        applyThemeToDocument({ palette, mode });
        // Flush the new palette once, before restoring control transitions.
        void root.offsetWidth;
      } finally {
        root.removeAttribute('data-notes-theme-change');
      }
    }, { immediate: true, flush: 'post' });

    watch(show_navbar, () => {
      scheduleMessageViewportMetrics();
    });

    watch(() => route.fullPath, () => {
      scheduleMessageViewportMetrics();
    });

    const auto_login = () => {
      $.ajax({
        url: `${BASE_URL}/api/user/auto-login/`,
        type: "POST",
        complete: sessionReady,
        success(resp) {
          if (resp.error_message === "success" && bindSession(resp.sessionId)) {
            const is_logined = true;
            store.dispatch("login", {
              username: resp.username,
              is_logined,
            });
            store.commit("setFirstLogin");
            store.commit("setAutoLogin");
          } else {
            store.dispatch("cleaninfo");
            ElMessage.error(t('auth.unknownSuccessError'));
          }
        },
        error(resp) {
          // 401/403 simply means there is no valid login cookie yet.
          if (resp.status === 401 || resp.status === 403) {
            store.dispatch("cleaninfo");
            return;
          }

          ElMessage.error(
            getHttpErrorMessage(
              t,
              resp.status,
              COMMON_HTTP_ERROR_KEY_MAP
            )
          );
          store.dispatch("cleaninfo");
        }
      });
    }

    onMounted(() => {
      scheduleMessageViewportMetrics();
      window.addEventListener('resize', handleViewportChange);
      auto_login();
    });

    onBeforeUnmount(() => {
      window.removeEventListener('resize', handleViewportChange);
    });

    return {
      is_reading_route,
      navIntro, checkingSession, sessionHint, timeline, phase, end,
    };
  },
}
</script>

<style>
.app-shell {
  display: flow-root;
  min-height: 100vh;
  padding-bottom: 18px;
}

.session-progress { position: relative; pointer-events: none; }

.app-shell--reading {
  padding-bottom: 0;
}
</style>
