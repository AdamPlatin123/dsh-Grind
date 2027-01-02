/** 收哪些格式，只在这里写一遍：选文件、挑文件夹、宿主认格式、去后缀都照它。 */
/** 放映版（pps、ppsx）和带宏的（pptm、docm）里面是同一种东西，照普通的转。 */
export const OFFICE = {
    doc: 'doc', docx: 'docx', docm: 'docx', odt: 'odt',
    ppt: 'ppt', pps: 'ppt', pptx: 'pptx', ppsx: 'pptx', pptm: 'pptx', ppsm: 'pptx', odp: 'odp',
};
const TEXT = ['md', 'markdown', 'txt', 'epub'];
const PICTURES = ['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp'];
const endingOf = (name) => /\.([a-z]+)$/i.exec(name)?.[1]?.toLowerCase() ?? '';
const among = (list, name) => list.includes(endingOf(name));
export const officeOf = (name) => OFFICE[endingOf(name)];
export const isText = (name) => among(TEXT, name);
export const isEpub = (name) => endingOf(name) === 'epub';
export const isMarkdown = (name) => among(['md', 'markdown'], name);
export const isPicture = (name) => among(PICTURES, name);
/** 要变成一页一页的：PDF、Word、PPT。 */
export const isPaged = (name) => endingOf(name) === 'pdf' || officeOf(name) !== undefined;
const dotted = (list) => list.map((one) => `.${one}`).join();
export const PHOTOS = dotted(PICTURES);
const PAPERS = ['pdf', ...Object.keys(OFFICE), ...TEXT];
/** 一份一份的，不带照片：别人发来的课缺哪本，就放哪本。 */
export const ACCEPT_BOOKS = dotted(PAPERS);
export const ACCEPT = dotted([...PAPERS, ...PICTURES]);
/** 去掉认得的后缀。别的不去：「3.5 节」里的点不是后缀。 */
export const bareName = (name) => (isPaged(name) || isText(name) || isPicture(name) ? name.replace(/\.[a-z]+$/i, '') : name);
//# sourceMappingURL=formats.js.map