<script setup>
import { computed } from 'vue';

defineOptions({
  name: 'TaskTreeNode'
});

const props = defineProps({
  node: {
    type: Object,
    required: true
  },
  tasksByNode: {
    type: Object,
    required: true
  },
  currentTaskId: {
    type: String,
    default: null
  }
});

const indentLevel = computed(() => Math.max(props.node.level - 1, 0));
const nodeTasks = computed(() => props.tasksByNode[props.node.key] || []);

const taskClass = (task) => ({
  'task-tree-item': true,
  'is-current': task.id === props.currentTaskId,
  'is-completed': task.status === 'completed',
  'is-locked': task.status === 'locked'
});
</script>

<template>
  <li class="task-tree-node">
    <div class="task-tree-node-title" :style="{ paddingLeft: `${indentLevel * 12}px` }">
      <span class="node-title">{{ node.title }}</span>
    </div>

    <ul v-if="nodeTasks.length" class="task-tree-list">
      <li
        v-for="task in nodeTasks"
        :key="task.id"
        :class="taskClass(task)"
        :style="{ paddingLeft: `${(indentLevel + 1) * 12}px` }"
      >
        <span class="task-type">{{ task.type }}</span>
        <span class="task-label">{{ task.label }}</span>
      </li>
    </ul>

    <ul v-if="node.children && node.children.length" class="task-tree-list">
      <TaskTreeNode
        v-for="child in node.children"
        :key="child.key"
        :node="child"
        :tasks-by-node="tasksByNode"
        :current-task-id="currentTaskId"
      />
    </ul>
  </li>
</template>
