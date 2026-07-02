<template>
  <FormGroup :error="touched && !valid">
    <JsonFieldEditor
      :value="value"
      :disabled="readOnly"
      @input="updateValue($event)"
      @focus="touch()"
      @blur="touch()"
    />

    <template #error>
      {{ error }}
    </template>
  </FormGroup>
</template>

<script>
import FormGroup from '@baserow/modules/core/components/FormGroup'
import JsonFieldEditor from '@baserow/modules/database/components/field/JsonFieldEditor'
import rowEditField from '@baserow/modules/database/mixins/rowEditField'

export default {
  name: 'RowEditFieldJSON',
  components: { FormGroup, JsonFieldEditor },
  mixins: [rowEditField],
  emits: ['update'],
  methods: {
    updateValue(value) {
      if (!this.readOnly) {
        this.$emit('update', value, this.value)
      }
    },
  },
}
</script>
