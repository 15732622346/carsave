export default {
  pages: [
    'pages/home/index',
    'pages/vehicle/index',
    'pages/maintenance/index',
    'pages/profile/index',
    'pages/vehicle-form/index',
    'pages/maintenance-form/index',
    'pages/feedback/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#fff',
    navigationBarTitleText: '车保管家',
    navigationBarTextStyle: 'black'
  },
  tabBar: {
    color: '#666666',
    selectedColor: '#007aff',
    backgroundColor: '#ffffff',
    borderStyle: 'black',
    custom: true,
    list: [
      {
        pagePath: 'pages/home/index',
        text: '🏠\n首页'
      },
      {
        pagePath: 'pages/vehicle/index',
        text: '🚗\n车辆'
      },
      {
        pagePath: 'pages/maintenance/index',
        text: '🔧\n保养'
      },
      {
        pagePath: 'pages/profile/index',
        text: '👤\n我的'
      }
    ]
  }
}
