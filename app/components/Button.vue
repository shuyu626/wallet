<template>
  <v-btn
    :color="color"
    :variant="variant"
    :size="size"
    :density="density"
    :rounded="rounded"
    :icon="icon"
    :prepend-icon="prependIcon"
    :append-icon="appendIcon"
    :disabled="disabled"
    :loading="loading"
    :elevation="elevation"
    :ripple="ripple"
    :block="block"
    :type="type"
    v-bind="$attrs"
    @click="handleClick"
  >
    <slot />
  </v-btn>
</template>

<script setup>
defineOptions({
  inheritAttrs: false
})

const props = defineProps({
  // Core props
  variant: {
    type: String,
    default: undefined
  },
  color: {
    type: String,
    default: undefined
  },

  // Size and density
  size: {
    type: String,
    default: undefined
  },
  density: {
    type: String,
    default: undefined
  },

  // Shape
  rounded: {
    type: [Boolean, String],
    default: undefined
  },

  // Icons
  icon: {
    type: String,
    default: undefined
  },
  prependIcon: {
    type: String,
    default: undefined
  },
  appendIcon: {
    type: String,
    default: undefined
  },

  // States
  disabled: {
    type: Boolean,
    default: false
  },
  loading: {
    type: Boolean,
    default: false
  },

  // Styling
  elevation: {
    type: [Number, String],
    default: undefined
  },
  ripple: {
    type: Boolean,
    default: true
  },
  block: {
    type: Boolean,
    default: false
  },

  // Other
  type: {
    type: String,
    default: 'button'
  }
})

const emit = defineEmits(['click'])

const handleClick = (event) => {
  emit('click', event)
}
</script>
