import { useState } from 'react'
import { getInitials } from '../../settings/settingsModel'

// Shows the profile image when it loads, otherwise the user's initials.
export default function Avatar({ fullName, imageUrl, className = 'h-9 w-9 text-sm' }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const showImage = imageUrl && failedUrl !== imageUrl

  return showImage ? (
    <img src={imageUrl} alt="" onError={() => setFailedUrl(imageUrl)} className={`${className} rounded-full object-cover`} />
  ) : (
    <span className={`${className} flex items-center justify-center rounded-full bg-emerald-100 font-semibold text-emerald-700`}>
      {getInitials(fullName)}
    </span>
  )
}
