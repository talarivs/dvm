export const Menu: any = {
  'Product Health': [
    { name: 'Product Metrics', icon: 'bar_chart', path: '/product-metrics' },
    {
      name: 'Simulate',
      icon: 'trending_up',
      path: '/simulate',
      children: [
        { name: 'Basic Simulation', icon: 'timeline', path: '/simulate' },
        { name: 'Advanced Simulation', icon: 'science', path: '/simulate2' },
      ],
    },
    { name: 'KBF Survey', icon: 'list_alt', path: '/survey' },
    { name: 'Audit Survey', icon: 'check_circle', path: '/audit' },
    {
      name: 'PHI Comparision',
      icon: 'track_changes',
      path: '/impr-tracking-a-a'
    },
  ],
  Ideation: [
    { name: 'Ideas Hopper', icon: 'lightbulb', path: '/ideas-hopper' },
    { name: 'SIM Planning', icon: 'event_note', path: '/sim-planning' },
    { name: 'AOP Planning', icon: 'assessment', path: '/aop-planning' },
  ],
  'Current Projects': [
    { name: 'Project List', icon: 'folder_open', path: '/project-list' },
    { name: 'AOP Management', icon: 'sync', path: '/aop-mgmnt' },
    {
      name: 'Spend Analysis',
      icon: 'request_quote',
      path: 'spend-analysis-overall',
      children: [
        // {
        //   name: 'Spend Analysis Summary',
        //   icon: 'dashboard',
        //   path: 'spend-analysis-overall',
        //    children: [
        {
          name: 'YTD spends from AOP dashboard',
          icon: 'dashboard',
          path: '/spend-analysis-overall',
        },
        {
          name: 'YTD spends from Clarity',
          icon: 'dashboard',
          path: '/spend-analysis-detailed',
        },
   //   ]
    //    },
        {
          name: 'Spends analysis by PHI Parameters',
          icon: 'dashboard',
          path: '/spend-analysis-view',
        }
      ],
    },
  ],
  'Product Improvement': [
    {
      name: 'Spend Effectiveness',
      icon: 'price_check',
      path: '/spend-effectiveness',
      children: [
        { name: 'Spend Effectiveness', icon: 'price_check', path: '/spend-effectiveness'},
        { name: 'Spend Allocation', icon: 'stacked_bar_chart', path: '/spend-allocation' },
      ],
    },
     {
      name: 'Improvement Tracking',
      icon: 'track_changes',
      path: '/impr-tracking-a-e',
       children: [
        { name: 'Improvement Tracking', icon: 'track_changes', path: '/impr-tracking-a-e' },
        { name: 'Set Future Expectations', icon: 'science', path: '/set-future-expectations' },
      ],
    },
  ],
};
