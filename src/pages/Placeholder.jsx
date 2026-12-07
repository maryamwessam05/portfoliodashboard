import { Link } from 'react-router-dom'
import { Page } from '../components/Shell'

export default function Placeholder({ title, missing }) {
  return (
    <Page title={title} crumb={missing ? null : `${title} / List`}>
      <div className="card empty" style={{ maxWidth: 560 }}>
        <p className="h2" style={{ marginTop: 0 }}>{missing ? 'This page doesn’t exist' : 'Not designed yet'}</p>
        <p style={{ fontSize: 12, lineHeight: '18px', margin: '10px 0 18px' }}>
          {missing
            ? 'The link you followed doesn’t go anywhere.'
            : `The ${title.toLowerCase()} screen isn’t in the Figma file yet. Once it’s designed it will be built here.`}
        </p>
        <Link to="/" className="btn btn--outline">Back to overview</Link>
      </div>
    </Page>
  )
}
