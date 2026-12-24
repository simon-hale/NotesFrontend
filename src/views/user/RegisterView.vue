<template>
    <div class="container auth-page">
        <div class="register-shell">
            <div class="register-panel">
                <form class="register-form" @submit.prevent>
                    <div class="mb-3">
                        <label for="username" class="form-label">{{ t('auth.username') }}</label>
                        <input v-model="username" type="text" class="form-control register-input" id="username" autocomplete="username">
                    </div>
                    <div class="mb-3">
                        <label for="password" class="form-label">{{ t('auth.password') }}</label>
                        <input v-model="password" type="password" class="form-control register-input" id="password" autocomplete="new-password">
                    </div>
                    <div class="mb-3">
                        <label for="confirmedPassword" class="form-label">{{ t('auth.confirmPassword') }}</label>
                        <input v-model="confirmedPassword" type="password" class="form-control register-input" id="confirmedPassword" autocomplete="new-password">
                    </div>
                    <div class="warning-message" role="alert">{{ error_message }}</div>
                    <button
                        v-on:click.prevent="register"
                        class="btn btn-primary register-button notes-submit"
                        :aria-busy="pending"
                        :disabled="pending || username === '' || password === '' || confirmedPassword === ''"
                    >
                        {{ t('auth.registerButton') }}
                        <span v-if="busyHint" class="notes-busy-line" aria-hidden="true"></span>
                    </button>
                    <div class="text-center inconsistent-message" aria-live="polite" v-if="password !== confirmedPassword">{{ t('changePassword.mismatch') }}</div>
                </form>
            </div>
        </div>
    </div>
</template>

<script>
import '@/styles/auth-form.css';
import { useBusyHint } from '@/utils/motion';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import $ from 'jquery';
import { BASE_URL } from "@/config"
import { getCurrentLanguage, getHttpErrorMessage } from '@/utils/http';

export default {
    name: 'RegisterView',
    setup(_, context) {
        const { t } = useI18n();
        let username = ref('');
        let password = ref('');
        let confirmedPassword = ref('');
        let error_message = ref('');
        const pending = ref(false);
        const busyHint = useBusyHint(pending);

        const register = () => {
            if (pending.value || username.value === '' || password.value === '' || confirmedPassword.value === '') return;

            pending.value = true;
            $.ajax({
                complete() { pending.value = false; },
                url: `${BASE_URL}/api/user/register/`,
                type: "POST",
                data: {
                    username: username.value,
                    password: password.value,
                    confirmedPassword: confirmedPassword.value,
                    language: getCurrentLanguage(),
                },
                success(resp){
                    if(resp.error_message !== 'success'){
                        error_message.value = resp.error_message;
                    }else{
                        context.emit('change_to_login_page');
                    }
                },
                error(resp) {
                    error_message.value = getHttpErrorMessage(t, resp.status);
                }
            })
        }

        return {
            t,
            username,
            password,
            confirmedPassword,
            error_message, pending, busyHint,
            register,
        }
    }
}
</script>

<style scoped>
.inconsistent-message {
    color: var(--notes-error);
    font-size: 80%;
    margin-top: 10px;
    margin-bottom: 10px;
}
</style>
