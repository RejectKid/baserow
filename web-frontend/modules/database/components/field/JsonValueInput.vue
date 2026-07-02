<template>
  <div
    class="json-field-value"
    :class="{ 'json-field-value--nested': depth > 0 }"
  >
    <div class="json-field-value__type-row">
      <select
        class="json-field-value__type-select"
        :value="valueType"
        :disabled="disabled"
        @change="changeType($event.target.value)"
        @focus="$emit('focus', $event)"
        @blur="$emit('blur', $event)"
      >
        <option value="object">{{ $t('jsonFieldEditor.typeObject') }}</option>
        <option value="array">{{ $t('jsonFieldEditor.typeArray') }}</option>
        <option value="text">{{ $t('jsonFieldEditor.typeText') }}</option>
        <option value="number">{{ $t('jsonFieldEditor.typeNumber') }}</option>
        <option value="boolean">{{ $t('jsonFieldEditor.typeBoolean') }}</option>
        <option value="null">{{ $t('jsonFieldEditor.typeEmpty') }}</option>
      </select>
    </div>

    <div
      v-if="valueType === valueTypes.OBJECT"
      class="json-field-value__container"
    >
      <div v-if="objectEntries.length === 0" class="json-field-value__empty">
        {{ $t('jsonFieldEditor.emptyObject') }}
      </div>
      <div
        v-for="(entry, index) in objectEntries"
        :key="index"
        class="json-field-value__object-row"
      >
        <FormInput
          class="json-field-value__key"
          :value="entry.key"
          :disabled="disabled"
          :placeholder="$t('jsonFieldEditor.keyPlaceholder')"
          @input="renameObjectKey(entry.key, $event)"
          @focus="$emit('focus', $event)"
          @blur="$emit('blur', $event)"
        />
        <JsonValueInput
          class="json-field-value__child"
          :value="entry.value"
          :disabled="disabled"
          :depth="depth + 1"
          @input="updateObjectValue(entry.key, $event)"
          @focus="$emit('focus', $event)"
          @blur="$emit('blur', $event)"
        />
        <ButtonIcon
          v-if="!disabled"
          type="secondary"
          icon="iconoir-trash"
          size="small"
          :title="$t('action.delete')"
          @click.prevent="removeObjectKey(entry.key)"
        />
      </div>
      <ButtonText
        v-if="!disabled"
        icon="iconoir-plus"
        tag="a"
        @click.prevent="addObjectProperty()"
      >
        {{ $t('jsonFieldEditor.addProperty') }}
      </ButtonText>
    </div>

    <div
      v-else-if="valueType === valueTypes.ARRAY"
      class="json-field-value__container"
    >
      <div v-if="arrayValue.length === 0" class="json-field-value__empty">
        {{ $t('jsonFieldEditor.emptyArray') }}
      </div>
      <div
        v-for="(item, index) in arrayValue"
        :key="index"
        class="json-field-value__array-row"
      >
        <div class="json-field-value__index">{{ index + 1 }}</div>
        <JsonValueInput
          class="json-field-value__child"
          :value="item"
          :disabled="disabled"
          :depth="depth + 1"
          @input="updateArrayItem(index, $event)"
          @focus="$emit('focus', $event)"
          @blur="$emit('blur', $event)"
        />
        <ButtonIcon
          v-if="!disabled"
          type="secondary"
          icon="iconoir-trash"
          size="small"
          :title="$t('action.delete')"
          @click.prevent="removeArrayItem(index)"
        />
      </div>
      <ButtonText
        v-if="!disabled"
        icon="iconoir-plus"
        tag="a"
        @click.prevent="addArrayItem()"
      >
        {{ $t('jsonFieldEditor.addItem') }}
      </ButtonText>
    </div>

    <FormInput
      v-else-if="valueType === valueTypes.TEXT"
      :value="textValue"
      :disabled="disabled"
      :placeholder="$t('jsonFieldEditor.valuePlaceholder')"
      @input="emitValue($event)"
      @focus="$emit('focus', $event)"
      @blur="$emit('blur', $event)"
    />

    <div v-else-if="valueType === valueTypes.NUMBER">
      <FormInput
        :value="numberText"
        :disabled="disabled"
        :error="numberError"
        placeholder="0"
        @input="updateNumber($event)"
        @focus="$emit('focus', $event)"
        @blur="$emit('blur', $event)"
      />
      <div v-if="numberError" class="json-field-value__error">
        {{ $t('jsonFieldEditor.invalidNumber') }}
      </div>
    </div>

    <select
      v-else-if="valueType === valueTypes.BOOLEAN"
      class="json-field-value__type-select"
      :value="String(value)"
      :disabled="disabled"
      @change="emitValue($event.target.value === 'true')"
      @focus="$emit('focus', $event)"
      @blur="$emit('blur', $event)"
    >
      <option value="true">true</option>
      <option value="false">false</option>
    </select>

    <div v-else class="json-field-value__empty">
      {{ $t('jsonFieldEditor.emptyValue') }}
    </div>
  </div>
</template>

<script>
import ButtonIcon from '@baserow/modules/core/components/ButtonIcon'
import ButtonText from '@baserow/modules/core/components/ButtonText'
import FormInput from '@baserow/modules/core/components/FormInput'
import {
  JSON_FIELD_VALUE_TYPES,
  cloneJsonValue,
  createJsonValueForType,
  getJsonValueType,
} from '@baserow/modules/database/utils/jsonField'

export default {
  name: 'JsonValueInput',
  components: { ButtonIcon, ButtonText, FormInput },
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
    depth: {
      type: Number,
      required: false,
      default: 0,
    },
  },
  emits: ['input', 'update:modelValue', 'focus', 'blur'],
  data() {
    return {
      numberText: this.valueToNumberText(this.value),
      numberError: false,
    }
  },
  computed: {
    valueTypes() {
      return JSON_FIELD_VALUE_TYPES
    },
    valueType() {
      return getJsonValueType(this.value)
    },
    objectValue() {
      return this.valueType === JSON_FIELD_VALUE_TYPES.OBJECT ? this.value : {}
    },
    objectEntries() {
      return Object.entries(this.objectValue).map(([key, entryValue]) => ({
        key,
        value: entryValue,
      }))
    },
    arrayValue() {
      return Array.isArray(this.value) ? this.value : []
    },
    textValue() {
      return typeof this.value === 'string' ? this.value : ''
    },
  },
  watch: {
    value(value) {
      if (getJsonValueType(value) === JSON_FIELD_VALUE_TYPES.NUMBER) {
        this.numberText = this.valueToNumberText(value)
        this.numberError = false
      }
    },
  },
  methods: {
    valueToNumberText(value) {
      return typeof value === 'number' && Number.isFinite(value)
        ? String(value)
        : ''
    },
    emitValue(value) {
      this.$emit('input', value)
      this.$emit('update:modelValue', value)
    },
    changeType(type) {
      this.numberError = false
      this.emitValue(createJsonValueForType(type, this.value))
    },
    updateNumber(value) {
      this.numberText = value
      if (String(value).trim() === '') {
        this.numberError = false
        this.emitValue(null)
        return
      }

      const numberValue = Number(value)
      this.numberError = !Number.isFinite(numberValue)
      if (!this.numberError) {
        this.emitValue(numberValue)
      }
    },
    getUniqueObjectKey(preferredKey, oldKey = null) {
      const baseKey = preferredKey
      const objectValue = this.objectValue
      if (baseKey === oldKey || !(baseKey in objectValue)) {
        return baseKey
      }

      let index = 2
      let key = `${baseKey}_${index}`
      while (key in objectValue) {
        index += 1
        key = `${baseKey}_${index}`
      }
      return key
    },
    addObjectProperty() {
      const key = this.getUniqueObjectKey('key')
      this.emitValue({ ...this.objectValue, [key]: null })
    },
    renameObjectKey(oldKey, newKey) {
      const finalKey = this.getUniqueObjectKey(newKey, oldKey)
      const updated = {}
      Object.entries(this.objectValue).forEach(([key, entryValue]) => {
        updated[key === oldKey ? finalKey : key] = entryValue
      })
      this.emitValue(updated)
    },
    updateObjectValue(key, entryValue) {
      this.emitValue({ ...this.objectValue, [key]: cloneJsonValue(entryValue) })
    },
    removeObjectKey(keyToRemove) {
      const updated = {}
      Object.entries(this.objectValue).forEach(([key, entryValue]) => {
        if (key !== keyToRemove) {
          updated[key] = entryValue
        }
      })
      this.emitValue(updated)
    },
    addArrayItem() {
      this.emitValue([...this.arrayValue, null])
    },
    updateArrayItem(index, itemValue) {
      const updated = [...this.arrayValue]
      updated[index] = cloneJsonValue(itemValue)
      this.emitValue(updated)
    },
    removeArrayItem(indexToRemove) {
      this.emitValue(
        this.arrayValue.filter((item, index) => index !== indexToRemove)
      )
    },
  },
}
</script>
