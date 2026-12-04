import ChartField from './chart-field'

/**
 * 内页统一的页头（v49）：一片墨线海图，标题与导语是岛——横线到字跟前断开、绕过去。
 * 首页留给竖线帘子：强的那一处只给入口，往里走换成横的，一眼分得出层次。
 */
export default function PageHead({ title, lead, meta }) {
  return (
    <header className="phead">
      <div className="phead__field" aria-hidden="true">
        <ChartField className="phead__canvas" avoid=".phead__title, .phead__lead" />
      </div>

      <div className="shell phead__inner">
        <h1 className="phead__title">{title}</h1>
        {lead ? <p className="phead__lead">{lead}</p> : null}
        {meta ? <div className="phead__meta">{meta}</div> : null}
      </div>
    </header>
  )
}
