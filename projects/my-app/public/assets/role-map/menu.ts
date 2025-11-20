export const Menu: any = {
  'Product Health': [
    { name: 'Product Metrics', icon: 'bar_chart', path: '/product-metrics', "pdfkey": "product-metrix" },
    {
      name: 'Simulate',
      icon: 'trending_up',
      path: '/simulate',
      children: [
        { name: 'Basic Simulation', icon: 'timeline', path: '/simulate', "pdfkey": "product-metrix" },
        { name: 'Advanced Simulation', icon: 'science', path: '/simulate2', "pdfkey": "product-metrix" },
      ],
      "pdfkey": "product-metrix"
    },
    { name: 'KBF Survey', icon: 'list_alt', path: '/survey', "pdfkey": "product-metrix" },
    { name: 'Audit Survey', icon: 'check_circle', path: '/audit', "pdfkey": "product-metrix" },
    {
      name: 'PHI Comparision',
      icon: 'track_changes',
      path: '/impr-tracking-a-a', "pdfkey": "product-metrix"
    },
  ],
  Ideation: [
    { name: 'Ideas Hopper', icon: 'lightbulb', path: '/ideas-hopper', "pdfkey": "ideation" },
    { name: 'SIM Planning', icon: 'event_note', path: '/sim-planning', "pdfkey": "ideation" },
    { name: 'AOP Planning', icon: 'assessment', path: '/aop-planning', "pdfkey": "ideation" },
  ],
  'Current Projects': [
    { name: 'Project List', icon: 'folder_open', path: '/project-list', "pdfkey": "current-projects" },
    { name: 'AOP Management', icon: 'sync', path: '/aop-mgmnt', "pdfkey": "current-projects" },
    {
      name: 'Spend Analysis',
      icon: 'request_quote',
      path: 'spend-analysis-overall',
      "pdfkey": "current-projects",
      children: [
        {
          name: 'Spend Analysis Summary',
          icon: 'dashboard',
          path: 'spend-analysis-overall',
          "pdfkey": "current-projects",
          children: [
            {
              name: 'YTD spends from AOP dashboard',
              icon: 'dashboard',
              path: '/spend-analysis-overall',
              "pdfkey": "current-projects"
            },
            {
              name: 'YTD spends from Clarity',
              icon: 'dashboard',
              path: '/spend-analysis-detailed',
              "pdfkey": "current-projects"
            }
          ]
        },
        {
          name: 'Spends analysis by PHI Parameters',
          icon: 'dashboard',
          path: '/spend-analysis-view',
        },
      ],
    },
  ],
  'Product Improvement': [
    {
      name: 'Spend Effectiveness',
      icon: 'price_check',
      path: '/spend-effectiveness',
      children: [
        { name: 'Spend Effectiveness', icon: 'price_check', path: '/spend-effectiveness', "pdfkey": "product-improvement" },
        { name: 'Spend Allocation', icon: 'stacked_bar_chart', path: '/spend-allocation', "pdfkey": "product-improvement" },
      ],
      "pdfkey": "product-improvement"
    },
    {
      name: 'Improvement Tracking',
      icon: 'track_changes',
      path: '/impr-tracking-a-e',
      "pdfkey": "product-improvement",
      children: [
        { name: 'Improvement Tracking', icon: 'track_changes', path: '/impr-tracking-a-e', "pdfkey": "product-improvement" },
        { name: 'Set Future Expectations', icon: 'science', path: '/set-future-expectations', "pdfkey": "product-improvement" },
      ],
    },
  ],
};
