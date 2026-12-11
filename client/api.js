export default async function api(path, method = 'GET', data) {
  const response = await fetch('/api/' + path, {
    method, headers: { 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(data || {})
  })
  if (response.status === 401 && !path.startsWith('auth/')) window.location.reload()
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

