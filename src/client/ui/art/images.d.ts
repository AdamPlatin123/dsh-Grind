/** 打包时图片会变成一段 `data:` 地址，直接写进 `client.js`（宿主只提供这一个文件）。 */
declare module '*.webp' {
  const url: string
  export default url
}
