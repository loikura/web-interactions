# SiteDock · 网页交互

可拖动的边缘便签导航、按页面启用的顶部工具栏、主题偏好、全站切换遮罩与浮球控制。支持键盘开关、系统减少动态效果和本地位置记忆。

## 使用

把 `public/` 合并到站点静态目录。以图文站核心的 `collection.html` 为例，复制 `.site-dock` 结构与顶部工具栏。用 `data-hide-on-mouse-leave` 标记需要在鼠标离开后自动收起的工具栏。

`pointer-drag.js` 的 `bindPointerDrag(handle, { scrollArea, move, finish })` 可独立绑定拖动手柄。返回的解绑函数适用于动态移除手柄；拖动中失去指针捕获会取消当前操作。`route.js` 对链接上的 `data-route` 启用过渡，并按站点设置调整动效。若使用视频段，提供自己的 `/media/section-draw.mp4`。浮球代码支持接入自定义宠物，渲染器和第三方角色动画不包含在本仓库。

## 许可

原创代码采用 [MIT](LICENSE)，允许使用、修改和再分发。第三方依赖及另行下载的素材按各自许可使用。
