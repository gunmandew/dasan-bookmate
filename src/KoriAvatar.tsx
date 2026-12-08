import {koriPortrait} from './kori';
export function KoriAvatar({id,className='',label}:{id?:string;className?:string;label?:string}){const portrait=koriPortrait(id);return <img className={`kori-avatar ${className}`} src={`${import.meta.env.BASE_URL}kori/${portrait.id}.png`} alt={label??`${portrait.label} 코리`} width={80} height={80} draggable={false}/>;}
