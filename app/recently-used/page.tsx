import {Directory} from '@/components/Shell';
export const metadata={title:'Recently used',robots:{index:false,follow:true}};
export default function Page(){return <div className="container main-content"><h1>Recently used</h1><p className="lead">Saved on this browser only.</p><Directory mode="recent"/></div>}
