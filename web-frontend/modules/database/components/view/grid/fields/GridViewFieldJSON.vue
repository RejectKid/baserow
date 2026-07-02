<template>
  <div
    ref="cell"
    class="grid-view__cell grid-field-json__cell active"
    :class="{ editing: opened }"
    @contextmenu="stopContextIfEditing($event)"
  >
    <div v-if="!opened" class="grid-field-json">{{ preview }}</div>
    <div v-else-if="editing" class="grid-field-json__editor">
      <JsonFieldEditor
        :value="copy"
        :disabled="readOnly"
        compact
        @input="copy = $event"
      />
    </div>
    <div v-else class="grid-field-json">{{ preview }}</div>
    <slot name="default" :slot-props="{ editing, opened }"></slot>
  </div>
</template>

<script>
import JsonFieldEditor from '@baserow/modules/database/components/field/JsonFieldEditor'
import gridField from '@baserow/modules/database/mixins/gridField'
import gridFieldInput from '@baserow/modules/database/mixins/gridFieldInput'
import {
  cloneJsonValue,
  formatJsonPreview,
  jsonValuesAreEqual,
} from '@baserow/modules/database/utils/jsonField'

export default {
  name: 'GridViewFieldJSON',
  components: { JsonFieldEditor },
  mixins: [gridField, gridFieldInput],
  emits: ['update'],
  computed: {
    preview() {
      return formatJsonPreview(this.value)
    },
  },
  methods: {
    prepareCopy(value) {
      return cloneJsonValue(value)
    },
    beforeSave(value) {
      return cloneJsonValue(value)
    },
    save() {
      this.opened = false
      this.editing = false
      const newValue = this.beforeSave(this.copy)

      if (jsonValuesAreEqual(newValue, this.value)) {
        return
      }
      this.$emit('update', newValue, this.value)
      this.afterSave()
    },
    canSaveByPressingEnter() {
      return false
    },
  },
}
</script>
