<template>
    <div class="container auth-page">
        <div class="login-shell">
            <div class="login-panel">
                <form class="login-form" @submit.prevent>
                    <div class="mb-3">
                        <label for="username" class="form-label">{{ t('auth.username') }}</label>
                        <input v-model="username" type="text" class="form-control login-input" id="username" autocomplete="username">
                    </div>
                    <div class="mb-3">
                        <label for="password" class="form-label">{{ t('auth.password') }}</label>
                        <input v-model="password" type="password" class="form-control login-input" id="password" autocomplete="current-password">
                    </div>
                    <el-checkbox v-model="autoLoginSelector" name="type" class="auto-login-checkbox">{{ t('auth.autoLogin') }}</el-checkbox>
                    <div class="warning-message" role="alert">{{ error_message }}</div>
                    <button
                        v-on:click.prevent="login"
                        class="btn btn-primary login-button notes-submit"
                        :aria-busy="pending"
                        :disabled="pending || username === '' || password === ''"
                    >
                        {{ t('auth.loginButton') }}
                        <span v-if="busyHint" class="notes-busy-line" aria-hidden="true"></span>
                    </button>
                </form>
            </div>
        </div>
    </div>
</template>

<script>
import '@/styles/auth-form.css';
import { useBusyHint } from '@/utils/motion';
import { ref } from 'vue';
import { useStore } from 'vuex';
import { useI18n } from 'vue-i18n';
import router from '@/router/index';
import $ from 'jquery';
import { BASE_URL } from "@/config"
import { AUTH_HTTP_ERROR_KEY_MAP, getHttpErrorMessage } from '@/utils/http';
import { bindSession } from '@/utils/webSession';

export default {
    name: 'LoginView',
    setup() {
        const store = useStore();
        let autoLoginSelector = ref(false);
        const { t } = useI18n();
        let username = ref('');
        let password = ref('');
        let error_message = ref('');
        const pending = ref(false);
        const busyHint = useBusyHint(pending);

        const submitLogin = () => {
            $.ajax({
                complete() { pending.value = false; },
                url: `${BASE_URL}/api/user/login/`,
                type: "POST",
                data: {
                    username: username.value,
                    password: password.value,
                    remember_me: String(autoLoginSelector.value),
                },
                success(resp) {
                    if (resp.error_message === "success" && bindSession(resp.sessionId, true)) {
                        const is_logined = true;
                        store.dispatch("login", {
                            username: resp.username || username.value,
                            is_logined
                        });
                        store.commit("setFirstLogin");
                        router.push({name: "filedisk"});
                    } else {
                        error_message.value = t('auth.unknownSuccessError');
                    }
                },
                error(resp) {
                    error_message.value =
                        getHttpErrorMessage(t, resp.status, AUTH_HTTP_ERROR_KEY_MAP);
                }
            })
        }

        const login = () => {
            if (pending.value || username.value === '' || password.value === '') return;

            pending.value = true;
            error_message.value = '';

            $.ajax({
                url: `${BASE_URL}/api/user/csrf/`,
                type: "GET",
                cache: false,
                success() {
                    submitLogin();
                },
                error(resp) {
                    pending.value = false;
                    error_message.value =
                        getHttpErrorMessage(t, resp.status);
                }
            })
        }

        return {
            autoLoginSelector,
            t,
            username,
            password,
            error_message, pending, busyHint,
            login,
        }
    }
}
</script>

<style scoped>
.login-shell {
    margin-bottom: 20px;
}

:deep(.auto-login-checkbox.el-checkbox) {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 2px;
    color: var(--text-secondary);
    --el-checkbox-text-color: var(--text-secondary);
    --el-checkbox-checked-text-color: var(--text-primary);
    --el-checkbox-checked-icon-color: var(--accent-contrast);
    --el-checkbox-input-border-color-hover: var(--border-accent);
}

:deep(.auto-login-checkbox .el-checkbox__input) {
    display: inline-flex;
    align-items: center;
}

:deep(.auto-login-checkbox .el-checkbox__label) {
    display: inline-flex;
    align-items: center;
    padding-left: 0;
    color: inherit;
    font-weight: 600;
    line-height: 1.2;
}

:deep(.auto-login-checkbox .el-checkbox__inner) {
    width: 16px;
    height: 16px;
    border-color: var(--border-strong);
    background-color: var(--surface-card-strong);
}

@media (hover: hover) {
  :deep(.auto-login-checkbox:hover .el-checkbox__inner) {
      border-color: var(--border-accent);
  }
}

:deep(.auto-login-checkbox .el-checkbox__input.is-checked .el-checkbox__inner),
:deep(.auto-login-checkbox .el-checkbox__input.is-indeterminate .el-checkbox__inner) {
    border-color: var(--accent-strong);
    background-color: var(--accent-strong);
}

:deep(.auto-login-checkbox .el-checkbox__input.is-checked + .el-checkbox__label) {
    color: var(--text-primary);
}

:deep(.auto-login-checkbox .el-checkbox__input.is-focus .el-checkbox__inner) {
    box-shadow: 0 0 0 3px var(--accent-soft);
}

@media (max-width: 768px) {
    .login-shell {
        margin-bottom: 16px;
    }
}
</style>
