import {Directory} from '@/components/Shell';
export const metadata={title:'Favourites',robots:{index:false,follow:true}};
export default function Page(){return <div className="container main-content"><h1>Favourites</h1><p className="lead">Saved on this browser only.</p><Directory mode="fav"/></div>}
