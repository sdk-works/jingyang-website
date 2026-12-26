import { localizeTree } from './translate'
import type { Locale } from './locales'
export const principleModes = ['ventilation', 'cooling', 'shading', 'irrigation'] as const
export type PrincipleMode = typeof principleModes[number]
function principlesCopyBase(locale: Locale) {
  const zh = locale === 'zh'
  return {
    title: zh ? '看得见的温室工作原理' : 'See How A Greenhouse Works',
    intro: zh ? '切换系统、调节开度，观察空气、阳光与水如何在温室中流动。' : 'Switch systems and adjust the controls to explore air, light and water inside a greenhouse.',
    pageTitle: zh ? '温室原理动画' : 'How Greenhouses Work',
    badge: zh ? '交互原理示意' : 'INTERACTIVE EXPLAINER',
    modelBadge: zh ? '三维温室 · 交互展示' : '3D GREENHOUSE · INTERACTIVE',
    modelView: zh ? '温室模型视图' : 'Greenhouse model view',
    cutaway: zh ? '内部剖视' : 'Cutaway', exterior: zh ? '完整外观' : 'Exterior',
    resetView: zh ? '复位视角' : 'Reset view',
    dragHint: zh ? '拖动旋转 · 手机双指旋转' : 'Drag to rotate · Two fingers on mobile',
    pause: zh ? '暂停动画' : 'Pause motion', play: zh ? '播放动画' : 'Play motion', reset: zh ? '恢复默认' : 'Reset',
    enabled: zh ? '系统已开启' : 'System on', disabled: zh ? '系统已关闭' : 'System off',
    toggle: zh ? '开启当前系统' : 'Enable this system',
    operation: zh ? '工作过程' : 'How it works', outcome: zh ? '观察变化' : 'What to observe',
    zero: zh ? '当前调节量为 0，流动与设备动作停止。' : 'The control is at 0. Flow and equipment motion stop.',
    off: zh ? '当前系统已关闭。开启后可观察设备动作与流动方向。' : 'This system is off. Turn it on to explore its equipment and flow direction.',
    note: zh ? '原理示意，非工程仿真。实际效果取决于气候、棚型、设备选型与控制策略。' : 'Conceptual illustration, not an engineering simulation. Actual performance depends on climate, structure, equipment and controls.',
    reduced: zh ? '已遵循系统的减少动态效果设置，静态图仍可调节。' : 'Reduced motion is enabled. You can still adjust the static illustration.',
    diagram: zh ? '双跨温室剖面示意，展示屋顶开窗、湿帘风机、遮阳幕与滴灌管路的位置和流动方向。' : 'Cutaway greenhouse illustration showing roof vents, a cooling pad and exhaust fan, a shade screen and drip irrigation lines.',
    explore: zh ? '查看完整原理介绍' : 'Explore greenhouse principles',
    modes: {
      ventilation: {
        name: zh ? '开窗通风' : 'Natural ventilation', control: zh ? '天窗开度' : 'Roof vent opening',
        description: zh ? '打开屋顶通风窗，为空气交换提供通道。热浮力和风压共同推动室内外空气流动。' : 'Roof vents provide an exchange path. Buoyancy and wind pressure help move air between the greenhouse and outdoors.',
        steps: zh ? ['侧部开口引入空气', '室内空气交换、热空气上升', '空气经屋顶通风口排出'] : ['Air enters through side openings', 'Air mixes and warmer air rises', 'Air leaves through the roof vents'],
        observation: zh ? '调大开度，天窗打开更明显，示意气流更强；实际换气量还受风速、风向与温差影响。' : 'A larger opening raises the vents and strengthens the illustrated flow. Actual exchange also depends on wind and temperature differences.',
        legend: zh ? ['蓝色粒子 · 进入空气', '橙色粒子 · 排出空气', '屋顶窗 · 开合位置'] : ['Blue particles · incoming air', 'Orange particles · outgoing air', 'Roof vents · opening position'],
      },
      cooling: {
        name: zh ? '湿帘风机' : 'Pad & fan cooling', control: zh ? '风机运行强度（示意）' : 'Fan intensity (illustrative)',
        description: zh ? '抽风机使空气经过湿润的湿帘进入温室，水分蒸发吸热，气流再穿过种植区排出。' : 'An exhaust fan draws air through a wetted pad. Evaporation absorbs heat as air enters, then air crosses the growing area and exits.',
        steps: zh ? ['水泵使湿帘保持湿润', '风机抽风，空气穿过湿帘', '气流穿过作物区后排出'] : ['A pump wets the cooling pad', 'The fan draws air through the pad', 'Air crosses the crop area and exits'],
        observation: zh ? '风机加速时，示意气流加快。蒸发降温潜力受室外干湿球温差限制，高湿环境下降温能力减弱。' : 'Higher fan intensity speeds up the illustrated flow. Evaporative cooling is limited by the outdoor wet-bulb depression and is less effective in humid conditions.',
        legend: zh ? ['左侧蓝色板 · 湿帘', '蓝色粒子 · 气流方向', '右侧旋转叶片 · 排风机'] : ['Blue panel · cooling pad', 'Blue particles · airflow', 'Rotating blades · exhaust fan'],
      },
      shading: {
        name: zh ? '遮阳调光' : 'Shade control', control: zh ? '遮阳幕展开比例' : 'Screen deployment',
        description: zh ? '遮阳幕沿支撑结构展开，减少进入种植区的太阳辐射。展开比例表示覆盖范围，不等于材料遮光率。' : 'A shade screen deploys along its supports to reduce solar radiation entering the growing area. Deployment indicates coverage, not the material’s shading factor.',
        steps: zh ? ['太阳辐射到达温室顶部', '驱动机构展开遮阳幕', '部分辐射被遮挡，透射光减少'] : ['Solar radiation reaches the greenhouse', 'The drive deploys the screen', 'The screen intercepts part of the radiation'],
        observation: zh ? '展开比例增大时，绿色幕布覆盖范围扩大，下方光线减弱；应结合光照、作物需求与通风条件控制。' : 'Greater deployment covers more of the roof and dims the rays below. Operation should account for crop light needs and ventilation.',
        legend: zh ? ['金色粒子 · 太阳辐射', '绿色网面 · 遮阳幕', '幕下光线 · 透射示意'] : ['Gold particles · solar radiation', 'Green mesh · shade screen', 'Lower rays · transmitted light'],
      },
      irrigation: {
        name: zh ? '水肥滴灌' : 'Drip fertigation', control: zh ? '供液强度（示意）' : 'Delivery intensity (illustrative)',
        description: zh ? '经配比、过滤后的水肥溶液进入主管和滴灌支管，由滴头输送至根区。' : 'Mixed and filtered nutrient solution travels through the main pipe and drip lines to emitters at the root zone.',
        steps: zh ? ['配液与过滤', '泵送至主管、支管', '滴头向根区输送水肥'] : ['Mixing and filtration', 'Pumping through main and lateral lines', 'Emitters deliver solution to the roots'],
        observation: zh ? '供液强度增大时，示意水滴与管路流动加快。实际灌溉量、频率与浓度需按作物、基质及水质确定。' : 'Higher intensity speeds up the illustrated droplets and pipe flow. Actual volume, frequency and concentration depend on crops, growing media and water quality.',
        legend: zh ? ['左侧水箱 · 配液与过滤', '蓝色管线 · 主管与支管', '下落水滴 · 根区滴灌'] : ['Tank · mixing and filtration', 'Blue lines · main and laterals', 'Falling drops · root-zone delivery'],
      },
    },
  }
}

export const principlesCopy = (locale: Locale) => localizeTree(principlesCopyBase(locale), locale)
