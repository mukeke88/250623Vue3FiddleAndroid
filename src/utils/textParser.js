// Helper for sentence splitting
export function splitSentences(text, language = 'chinese') {
  if (!text) return [];
  let regex;
  if (language === 'english') {
    regex = /([^.!?]+[.!?]?)/g;
  } else {
    regex = /([^\u3002\uff01\uff1f]+[\u3002\uff01\uff1f]?)/g;
  }
  const matches = text.match(regex);
  if (!matches) return [];
  return matches.map((s) => s.trim()).filter((s) => s.length > 0);
}

// Tree Node Class
class Node {
  constructor(level, title, parent = null, key = '') {
    this.level = level;
    this.title = title;
    this.parent = parent;
    this.children = [];
    this.ownText = ''; // Text directly under this heading
    this.fullText = ''; // Computed later: ownText + children's fullText
    this.id = null; // Assigned during flattening
    this.key = key;
  }

  addText(text) {
    this.ownText += (this.ownText ? '\n' : '') + text;
  }
}

/**
 * Parses markdown into a hierarchical tree.
 */
export function parseStructure(markdown) {
  const lines = markdown.split(/\r?\n/);
  const root = new Node(0, 'Root', null, 'root'); // Virtual root
  let current = root;

  const headingRegex = /^(#{1,6})\s+(.*)$/;

  for (const line of lines) {
    const match = line.match(headingRegex);
    if (match) {
      const level = match[1].length;
      const title = match[2].trim();
      const newNode = new Node(level, title);

      // Find correct parent
      // If new level > current level, current is parent
      // If new level <= current level, traverse up until we find a parent with level < new level
      while (current.level >= level) {
        current = current.parent;
      }

      newNode.parent = current;
      current.children.push(newNode);
      newNode.key = `${current.key}.${current.children.length}`;
      current = newNode;
    } else {
      const trimmed = line.trim();
      if (trimmed) {
        current.addText(trimmed);
      }
    }
  }

  return root;
}

/**
 * Generates tasks based on strict bottom-up logic.
 */
export function generateLearningPath(root, language = 'chinese', splitSentencesEnabled = true) {
  const tasks = [];
  let globalIdCounter = 1;

  // Recursive function to process nodes
  // Returns the full content of the node (own + children)
  function processNode(node) {
    let combinedContent = node.ownText || '';
    const isVirtualRoot = node.level === 0;

    // 1. Process "Own Text" as a virtual leaf if it exists and node is not root
    if (!isVirtualRoot && node.ownText) {
      if (splitSentencesEnabled) {
        const sentences = splitSentences(node.ownText, language);

        // Sentences
        sentences.forEach((sent, sIdx) => {
          tasks.push({
            id: `n${globalIdCounter}_s${sIdx}`,
            type: 'sentence',
            label: `${node.title} (${language === 'english' ? 'Sentence' : 'Sentence'} ${sIdx + 1})`,
            content: sent,
            status: 'locked',
            parentInfo: node.title,
            nodeKey: node.key
          });
        });
      }

      // If node has children, we might want to consolidate "Own Text" as a mini-unit
      // before moving to children?
      // The prompt says: "Lowest-level units... memorize each sentence... then entire unit."
      // It doesn't explicitly say what to do with "Parent's intro text".
      // But consistent logic implies: Intro Text is a "Unit".
      // Let's add a "Intro Part" task if there are children.
      if (node.children.length > 0) {
        tasks.push({
          id: `n${globalIdCounter}_intro`,
          type: 'unit',
          label: `${node.title} (${language === 'english' ? 'Intro' : 'Intro'})`,
          content: node.ownText,
          status: 'locked',
          parentInfo: node.title,
          nodeKey: node.key
        });
      }
    }

    // 2. Process Children (Recursion)
    // "Sibling Units... in order"
    node.children.forEach((child) => {
      const childContent = processNode(child);
      combinedContent += (combinedContent ? '\n\n' : '') + childContent;
    });

    // 3. Process Self (Whole Unit)
    // "Memorize parent unit as a whole" (or leaf unit as a whole)
    // Skip for virtual root unless you want a "Whole Book" task
    if (!isVirtualRoot) {
      // If it's a leaf, the "Intro" task above wasn't added, so we add the "Full" task now.
      // If it's a parent, we now add the "Full Parent" task (containing everything).
      //
      // Note: If leaf, combinedContent === ownText.
      // If parent, combinedContent === ownText + children content.
      tasks.push({
        id: `n${globalIdCounter}_full`,
        type: node.children.length === 0 ? 'unit' : 'section', // Distinguish slightly
        label: `${node.title} (${language === 'english' ? 'Full' : 'Full'})`,
        content: combinedContent,
        status: 'locked',
        parentInfo: node.parent && node.parent.level > 0 ? node.parent.title : (language === 'english' ? 'Document' : 'Document'),
        nodeKey: node.key
      });

      globalIdCounter++;
    } else {
      // Root node: Generate "Full Document" task
      // Only if there's actual content
      if (combinedContent) {
        tasks.push({
          id: 'doc_full',
          type: 'book',
          label: language === 'english' ? 'Full Document' : 'Full Document',
          content: combinedContent,
          status: 'locked',
          parentInfo: '',
          nodeKey: 'root'
        });
      }
    }

    return combinedContent;
  }

  processNode(root);

  if (tasks.length > 0) {
    tasks[0].status = 'current';
  }

  return tasks;
}
