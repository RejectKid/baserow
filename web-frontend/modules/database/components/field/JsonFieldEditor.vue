<template>
  <div
    class="json-field-editor"
    :class="{ 'json-field-editor--compact': compact }"
    @focusout="$emit('blur', $event)"
    @focusin="$emit('focus', $event)"
  >
    <div class="json-field-editor__toolbar">
      <div class="json-field-editor__tabs">
        <button
          type="button"
          class="json-field-editor__tab"
          :class="{ 'json-field-editor__tab--active': mode === 'structured' }"
          :disabled="disabled"
          @click="setMode('structured')"
        >
          {{ $t('jsonFieldEditor.formMode') }}
        </button>
        <button
          type="button"
          class="json-field-editor__tab"
          :class="{ 'json-field-editor__tab--active': mode === 'raw' }"
          :disabled="disabled"
          @click="setMode('raw')"
        >
          {{ $t('jsonFieldEditor.rawMode') }}
        </button>
      </div>
      <ButtonText
        v-if="mode === 'raw' && !disabled"
        icon="iconoir-code"
        tag="a"
        @click.prevent="formatRawValue()"
      >
        {{ $t('jsonFieldEditor.format') }}
      </ButtonText>
    </div>

    <JsonValueInput
      v-if="mode === 'structured'"
      :value="valueOrEmpty"
      :disabled="disabled"
      @input="emitValue($event)"
      @focus="$emit('focus', $event)"
      @blur="$emit('blur', $event)"
    />

    <div v-else class="json-field-editor__raw">
      <FormTextarea
        :value="rawValue"
        :disabled="disabled"
        :error="rawError !== null"
        :rows="compact ? 8 : 12"
        :placeholder="$t('jsonFieldEditor.rawPlaceholder')"
        @input="updateRawValue($event)"
      />
      <div v-if="rawError !== null" class="json-field-editor__error">
        {{ rawError }}
      </div>
    </div>
  </div>
</template>

<script>
import ButtonText from '@baserow/modules/core/components/ButtonText'
import FormTextarea from '@baserow/modules/core/components/FormTextarea'
import JsonValueInput from '@baserow/modules/database/components/field/JsonValueInput'
import {
  cloneJsonValue,
  parseJsonValue,
  stringifyJsonValue,
} from '@baserow/modules/database/utils/jsonField'

export default {
  name: 'JsonFieldEditor',
  components: { ButtonText, FormTextarea, JsonValueInput },
  props: {
    value: {
      required: false,
      default: null,
      validator: () => true,
    },
    disabled: {
      type: Boolean,
      required: false,
      default: false,
    },
    compact: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  emits: ['input', 'update:modelValue', 'focus', 'blur'],
  data() {
    return {
      mode: 'structured',
      rawValue: stringifyJsonValue(this.value),
      rawError: null,
    }
  },
  computed: {
    valueOrEmpty() {
      return this.value === undefined ? null : this.value
    },
  },
  watch: {
    value: {
      deep: true,
      handler(value) {
        if (this.mode !== 'raw') {
          this.rawValue = stringifyJsonValue(value)
          this.rawError = null
        }
      },
    },
  },
  methods: {
    emitValue(value) {
      const cloned = cloneJsonValue(value)
      this.rawValue = stringifyJsonValue(cloned)
      this.rawError = null
      this.$emit('input', cloned)
      this.$emit('update:modelValue', cloned)
    },
    setMode(mode) {
      if (mode === this.mode) {
        return
      }

      if (mode === 'structured') {
        const result = parseJsonValue(this.rawValue)
        if (result.error !== null) {
          this.rawError = this.$t('jsonFieldEditor.invalidJson', {
            message: result.error.message,
          })
          return
        }
        this.emitValue(result.value)
      } else {
        this.rawValue = stringifyJsonValue(this.value)
        this.rawError = null
      }

      this.mode = mode
    },
    updateRawValue(value) {
      this.rawValue = value
      const result = parseJsonValue(value)
      if (result.error !== null) {
        this.rawError = this.$t('jsonFieldEditor.invalidJson', {
          message: result.error.message,
        })
        return
      }

      this.rawError = null
      this.$emit('input', result.value)
      this.$emit('update:modelValue', result.value)
    },
    formatRawValue() {
      const result = parseJsonValue(this.rawValue)
      if (result.error !== null) {
        this.rawError = this.$t('jsonFieldEditor.invalidJson', {
          message: result.error.message,
        })
        return
      }

      this.rawValue = stringifyJsonValue(result.value)
      this.rawError = null
    },
  },
}
</script>
