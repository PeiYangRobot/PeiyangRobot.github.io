import { defineConfig } from 'vitepress'

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: "PYRo",
  description: "天津大学北洋机甲文档站",
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    siteTitle: "PeiYang Robot",    
    logo: '/figure/校徽.png',
    nav: [

      { text: '嵌入式框架', link: '/PYRo-uCtrl-Unity/intro' },
      { text: '新生培训', 
        items: [
          { text: '电控培训', link: '' },
          { text: '机械培训', link: '' },
          { text: '硬件培训', link: '' },
          { text: '算法培训', link: '' },
          { text: '通识培训', link: '' },
          { text: 'RM培训', link: '' },
        ]
      },
      { text: '教程', 
        items: [
          { text: '导航栏', link: '/Course/intro' },
          { text: '嵌入式教程', link: '/Course/embedded/intro' },
          { text: '前端教程', link: '/Course/front-end/intro' },
          { text: '其他教程', link: '/Course/others/intro' },
        ]
      },
      { text: '队史馆', link: '/' },
      
    ],

//右侧侧边栏配置
 sidebar: {
  //嵌入式框架侧边栏
      '/PYRo-uCtrl-Unity': [
        {
          text: 'PYRo-uCtrl-Unity',
          items: [
            { text: '简介', link: '/PYRo-uCtrl-Unity/intro' },
            { text: '如何上手', link: '/PYRo-uCtrl-Unity/how_to_use' },
            { text: '开发须知', collapsed: true, items: [
              { text: '代码规范', link:'/PYRo-uCtrl-Unity/notice_before_start/code' },
              { text: '文档规范', link:'/PYRo-uCtrl-Unity/notice_before_start/doc' },
              { text: '提交规范', link:'/PYRo-uCtrl-Unity/notice_before_start/commit' },
          ]},
            
            { text: 'Algorithm', collapsed: true, items: [
              { text: '简介', link: '/PYRo-uCtrl-Unity/Algorithm/intro' },
              { text: 'common', link: '/PYRo-uCtrl-Unity/Algorithm/common' },
              { text: 'Powercontrol', link: '/PYRo-uCtrl-Unity/Algorithm/Powercontrol' },
              { text: 'CRC', link: '/PYRo-uCtrl-Unity/Algorithm/CRC' },
            ] },
            { text: 'Component', collapsed: true, items: [
              { text: '简介', link: '/PYRo-uCtrl-Unity/Component/intro' },
              { text: 'Image', link: '/PYRo-uCtrl-Unity/Component/Image' },
              { text: 'INS', link: '/PYRo-uCtrl-Unity/Component/INS' },
              { text: 'Motor', link: '/PYRo-uCtrl-Unity/Component/Motor' },
              { text: 'Powermeter', link: '/PYRo-uCtrl-Unity/Component/Powermeter' },
              { text: 'RC', link: '/PYRo-uCtrl-Unity/Component/RC' },
              { text: 'Referee', link: '/PYRo-uCtrl-Unity/Component/Referee' },
              { text: 'Supercap', link: '/PYRo-uCtrl-Unity/Component/Supercap' },
              { text: 'Warning', link: '/PYRo-uCtrl-Unity/Component/Warning' },
            ] },
            { text: 'Core', collapsed: true, items: [
              { text: '简介', link: '/PYRo-uCtrl-Unity/Core/intro' },
              { text: 'FSM', link: '/PYRo-uCtrl-Unity/Core/FSM' },
              { text: 'Lock', link: '/PYRo-uCtrl-Unity/Core/Lock' },
              { text: 'Memory', link: '/PYRo-uCtrl-Unity/Core/Memory' },
              { text: 'Task', link: '/PYRo-uCtrl-Unity/Core/Task' },
            ] },
            { text: 'Debug', collapsed: true, items: [
              { text: '简介', link: '/PYRo-uCtrl-Unity/Debug/intro' },
            
              { text: 'EDT', link: '/PYRo-uCtrl-Unity/Debug/EDT' },] },
            { text: 'Device', collapsed: true, items: [
              { text: '简介', link: '/PYRo-uCtrl-Unity/Device/intro' },
              { text: 'IMU 相关', link: '/PYRo-uCtrl-Unity/Device/BMI088' },
            ] },
            { text: 'Module', link: '/PYRo-uCtrl-Unity/Module/intro' },
            { text: 'Peripheral', collapsed: true, items: [
              { text: '简介', link: '/PYRo-uCtrl-Unity/Peripheral/intro' },
              { text: 'UART', link: '/PYRo-uCtrl-Unity/Peripheral/UART' },
              { text: 'CAN', link: '/PYRo-uCtrl-Unity/Peripheral/CAN' },
              { text: 'DWT', link: '/PYRo-uCtrl-Unity/Peripheral/DWT' },
            
              { text: 'USBCDC驱动', link: '/PYRo-uCtrl-Unity/Peripheral/USB_CDC' },] },
          ]
        }
      ],
      //教程侧边栏
       //教程-嵌入式开发
      '/Course/embedded':[
        { text: '大北洋能量机关', link: '/Course/others/Byjjdf' },
        {text: '返回', link: '/Course/index'},
        {text: '简介', link: '/Course/embedded/intro'},
        {text: '第三方库', collapsed: true, items: [
          {text: 'CMSIS DSP库', link: '/Course/embedded/third_party/cmsis_dsp'},
          {text: 'SEGGER RTT库', link: '/Course/embedded/third_party/rtt'},
        ]},
        {text: '开发工具', collapsed: true, items: [
          {text: 'CLion调试插件 (EDT)', link: '/Course/embedded/dev_tools/clion_plugin'},
          {text: 'Vscode工作流', collapsed: true, items: [
            {text: '简介', link: '/Course/embedded/dev_tools/vscode/intro'},
            {text: 'Debug配置与教学', link: '/Course/embedded/dev_tools/vscode/debug'},
          ]},
        ]},
      ],
      //教程-前端
      '/Course/front-end': [
        {text: '返回', link: '/Course/index'},
        {text: '简介', link: '/Course/front-end/intro'},
        {text: 'vitepress',collapsed: true, items: [
          {text: '使用vitepress搭建文档站', link: '/Course/front-end/vitepress/setup'},
          {text: '拉取与部署', link: '/Course/front-end/vitepress/clone'},
          {text: '编写Markdown文档', link: '/Course/front-end/vitepress/markdown'},
          {text: 'vitepress默认主题配置', link: '/Course/front-end/vitepress/default_theme'},
        
          { text: 'VScode文档站开发教程', link: '/Course/front-end/vitepress/VSCode_plugin' },]},
      ],
      //教程-其他
      '/Course/others': [
        {text: '返回', link: '/Course/index'},
        {text: '简介', link: '/Course/others/intro'},
        {text: 'VSCode配置图床', link: '/Course/others/VSCode_imgbed_cfg'},
        {text: 'GitHub配置PR_Agent', link: '/Course/others/PR_Agent'},
        {text: 'Git子模块', link: '/Course/others/git_submodules'},
        {text: '大符', link: '/Course/others/Byjjdf'},
        ]
    },

    outline: {
      level: [2, 3], // 显示 h2 到 h3 的标题
      label: '目录',  // 右侧栏顶部的标题文字
      
      
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/PeiYangRobot' },
      { icon: 'bilibili', link: 'https://space.bilibili.com/520634089?spm_id_from=333.337.0.0' },
      { icon: 'dji', link:'https://www.robomaster.com/zh-CN'}
    ],
    footer: {
      copyright: 'Copyright © 2026 - prsent PeiYang Robot'
    },
    search: {
      provider: 'local'
    },
  },
  markdown: {
    math: true, // 启用数学公式支持
  },
})


  

