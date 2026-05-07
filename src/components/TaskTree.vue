<script setup>
import { computed } from 'vue';
import { useLearningStore } from '../stores/learning';
import TaskTreeNode from './TaskTreeNode.vue';

const learningStore = useLearningStore();

const hasTasks = computed(() => learningStore.isLoaded && learningStore.tasks.length > 0);
const currentTaskId = computed(() => learningStore.currentTask?.id || null);

const tasksByNode = computed(() => {
  const map = {};
  learningStore.tasks.forEach((task) => {
    const key = task.nodeKey || 'root';
    if (!map[key]) {
      map[key] = [];
    }
    map[key].push(task);
  });
  return map;
});

const rootTasks = computed(() => tasksByNode.value.root || []);
const rootNodes = computed(() => learningStore.parsedStructure?.children || []);
const completedCount = computed(() => learningStore.tasks.filter((task) => task.status === 'completed').length);

const taskClass = (task) => ({
  'task-tree-item': true,
  'is-current': task.id === currentTaskId.value,
  'is-completed': task.status === 'completed',
  'is-locked': task.status === 'locked'
});
</script>

<template>
  <aside v-if="hasTasks" class="task-tree">
    <div class="task-tree-header">
      <span class="task-tree-title">Task Tree</span>
      <span class="task-tree-count">{{ completedCount }} / {{ learningStore.tasks.length }}</span>
    </div>

    <ul v-if="rootTasks.length" class="task-tree-list">
      <li v-for="task in rootTasks" :key="task.id" :class="taskClass(task)">
        <span class="task-type">{{ task.type }}</span>
        <span class="task-label">{{ task.label }}</span>
      </li>
    </ul>

    <ul v-if="rootNodes.length" class="task-tree-list">
      <TaskTreeNode
        v-for="node in rootNodes"
        :key="node.key"
        :node="node"
        :tasks-by-node="tasksByNode"
        :current-task-id="currentTaskId"
      />
    </ul>
  </aside>
</template>

<style scoped>
.task-tree {
  position: fixed;
  left: 20px;
  top: 90px;
  width: 260px;
  max-height: calc(100vh - 120px);
  overflow: auto;
  background: #f7f9fb;
  border: 1px solid #d6dee6;
  border-radius: 10px;
  padding: 12px 10px;
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.08);
  font-size: 13px;
  z-index: 20;
}

.task-tree-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px 8px;
  border-bottom: 1px solid #e2e8f0;
  margin-bottom: 8px;
}

.task-tree-title {
  font-weight: 600;
  color: #1f2933;
}

.task-tree-count {
  font-size: 12px;
  color: #52606d;
}

.task-tree-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

:deep(.task-tree-node) {
  margin-bottom: 6px;
}

:deep(.task-tree-node-title) {
  font-weight: 600;
  color: #334e68;
  margin: 6px 0 4px;
  line-height: 1.2;
}

:deep(.task-tree-item) {
  display: flex;
  gap: 6px;
  padding: 4px 6px;
  border-radius: 6px;
  line-height: 1.2;
  color: #243b53;
}

:deep(.task-type) {
  flex: 0 0 auto;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: #829ab1;
}

:deep(.task-label) {
  flex: 1;
  word-break: break-word;
}

:deep(.task-tree-item.is-completed) {
  color: #829ab1;
}

:deep(.task-tree-item.is-locked) {
  opacity: 0.65;
}

:deep(.task-tree-item.is-current) {
  background: #fff4d6;
  color: #513c06;
  border-left: 3px solid #f0b429;
  padding-left: 8px;
}

@media (max-width: 1100px) {
  .task-tree {
    position: static;
    width: 100%;
    max-height: none;
    margin-bottom: 16px;
  }
}
</style>
