import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { GroupDetailPage } from './pages/GroupDetailPage'
import { HomePage } from './pages/HomePage'
import { UsersPage } from './pages/UsersPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="groups/:id" element={<GroupDetailPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
