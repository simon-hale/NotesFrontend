<template>
    <form class="account-panel" @submit.prevent="change_password">
        <div class="account-panel__title">{{ t('account.changePassword') }}</div>
        <div class="account-panel__description">{{ t('changePassword.warning') }}</div>

        <div class="change-password-grid">
            <label for="curPassword" class="change-password-field">
                <span class="change-password-field__label">{{ t('changePassword.curPassword') }}</span>
                <input v-model="cur_password" type="password" class="form-control change-password-field__input" id="curPassword" autocomplete="current-password">
            </label>

            <label for="password" class="change-password-field">
                <span class="change-password-field__label">{{ t('changePassword.newPassword') }}</span>
                <input v-model="password" type="password" class="form-control change-password-field__input" id="password" autocomplete="new-password">
            </label>

            <label for="confirmedPassword" class="change-password-field">
                <span class="change-password-field__label">{{ t('changePassword.confirmPassword') }}</span>
                <input v-model="confirmedPassword" type="password" class="form-control change-password-field__input" id="confirmedPassword" autocomplete="new-password">
                <span v-if="show_mismatch" class="change-password-field__feedback" aria-live="polite">
                    {{ t('changePassword.mismatch') }}
                </span>
            </label>
        </div>

        <div v-if="error_message" class="account-panel__error" role="alert">
            {{ error_message }}
        </div>

        <div class="account-panel__actions">
            <button
                v-on:click.prevent="change_password"
                class="btn account-action-button account-action-button--accent account-action-button--full-mobile"
                :disabled="cur_password === '' || password === '' || confirmedPassword === ''"
            >
                {{ t('changePassword.submit') }}
            </button>
        </div>
    </form>
</template>

<script>
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

export default {
    name: "ChangePassword",
    props: {
        error_message: {
            type: String,
            required: false,
            default: '',
        }
    },
    setup(_, context) {
        const { t } = useI18n();
        let cur_password = ref('');
        let password = ref('');
        let confirmedPassword = ref('');
        const show_mismatch = computed(() => {
            if (password.value === '' && confirmedPassword.value === '') return false;
            return password.value !== confirmedPassword.value;
        });

        const change_password = () => {
            if (cur_password.value === '' || password.value === '' || confirmedPassword.value === '') return;

            context.emit("change_password", {
                "cur_password": cur_password.value,
                "password": password.value,
                "confirmedPassword": confirmedPassword.value,
            })
        }

        return {
            t,
            cur_password,
            password,
            confirmedPassword,
            show_mismatch,
            change_password,
        }
    }
}
</script>

<style scoped>
.account-panel {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.account-panel__title {
    font-size: 1.1rem;
    font-weight: 700;
    color: var(--text-primary);
}

.account-panel__description {
    color: var(--text-secondary);
    line-height: 1.65;
}

.account-panel__error {
    color: var(--notes-error);
    line-height: 1.6;
}

.account-panel__actions {
    display: flex;
    justify-content: flex-start;
}

.change-password-grid {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.change-password-field {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
}

.change-password-field__label {
    font-weight: 700;
    color: var(--text-primary);
}

.change-password-field__input {
    min-height: 48px;
    border-radius: 14px;
}

.change-password-field__feedback {
    color: var(--notes-error);
    font-size: 0.86rem;
    line-height: 1.5;
}

</style>
