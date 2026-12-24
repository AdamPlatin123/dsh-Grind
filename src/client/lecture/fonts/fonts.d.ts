/** 打包时字体会变成一段 `data:` 地址，直接写进 `client.js`。 */
declare module '*.woff2' {
  const url: string
  export default url
}
