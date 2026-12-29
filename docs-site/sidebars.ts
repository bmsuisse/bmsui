import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const sidebars: SidebarsConfig = {
  docsSidebar: [
    'intro',
    {
      type: 'category',
      label: '@bmsuisse/ui',
      link: {type: 'doc', id: 'ui/getting-started'},
      items: ['ui/getting-started', 'ui/primitives', 'ui/patterns', 'ui/animated-brand', 'ui/hooks', 'ui/pwa', 'ui/blade', 'ui/translations', 'ui/native'],
    },
    {
      type: 'category',
      label: '@bmsuisse/datagrid',
      link: {type: 'doc', id: 'datagrid/getting-started'},
      items: [
        'datagrid/getting-started',
        'datagrid/columns-and-filters',
        'datagrid/server-vs-client',
        'datagrid/row-grouping',
        'datagrid/inline-editing',
        'datagrid/cell-editing',
        'datagrid/tree-data-grid',
        'datagrid/column-selector',
        'datagrid/translations',
      ],
    },
    'screenshots',
  ],
};

export default sidebars;
