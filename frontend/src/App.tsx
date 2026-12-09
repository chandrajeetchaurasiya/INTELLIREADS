import { useEffect, useMemo, useState } from 'react'
import {
  Search, BookOpen, Bookmark, Sparkles, Star, ArrowUpRight,
  Heart, X, SlidersHorizontal, ChevronDown, LoaderCircle,
  Compass, BookMarked
} from 'lucide-react'
import './App.css'

type Book = {
  id: string
  title: string
  subtitle?: string
  authors: string[]
  publisher?: string
  publishedDate?: string
  description?: string
  pageCount?: number
  categories: string[]
  averageRating?: number
  ratingsCount?: number
  language?: string
  thumbnail?: string
  previewLink?: string
  infoLink?: string
  isbn?: string
}

const API = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000') + '/api'
const FAVORITES_KEY = 'intellireads-favorites'

function App() {
  const [query, setQuery] = useState('')
  const [books, setBooks] = useState<Book[]>([])
  const [favorites, setFavorites] = useState<Book[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]')
    } catch {
      return []
    }
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)
  const [activeTab, setActiveTab] = useState<'discover' | 'saved'>('discover')
  const [sort, setSort] = useState<'relevance' | 'newest'>('relevance')
  const [selectedBook, setSelectedBook] = useState<Book | null>(null)

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites))
  }, [favorites])

  const visibleBooks = activeTab === 'saved' ? favorites : books

  const featured = useMemo(
    () => books.filter(book => book.thumbnail).slice(0, 5),
    [books]
  )

  async function searchBooks(searchTerm = query, orderBy = sort) {
    const term = searchTerm.trim()
    if (term.length < 2) {
      setError('Please enter at least two characters to search.')
      return
    }

    setLoading(true)
    setError('')
    setActiveTab('discover')
    setSearched(true)

    try {
      const params = new URLSearchParams({
        q: term,
        page: '0',
        limit: '20',
        order_by: orderBy,
      })
      const response = await fetch(`${API}/books/search?${params}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to search books.')
      }

      const results = data.books || data.items || []
          setBooks(results)
      if (!results.length) {
        setError('No books found. Try another title, author or subject.')
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  function toggleFavorite(book: Book) {
    setFavorites(current =>
      current.some(item => item.id === book.id)
        ? current.filter(item => item.id !== book.id)
        : [...current, book]
    )
  }

  function isFavorite(id: string) {
    return favorites.some(book => book.id === id)
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={() => {
          setActiveTab('discover')
          setSelectedBook(null)
        }}>
          <span className="brand-mark"><BookOpen size={21} /></span>
          <span>intelli<span>reads</span><small>THE ART OF DISCOVERY</small></span>
        </a>
        <nav className="top-nav">
          <button className={activeTab === 'discover' ? 'nav-link active' : 'nav-link'}
            onClick={() => setActiveTab('discover')}>
            Discover
          </button>
          <button className={activeTab === 'saved' ? 'nav-link active' : 'nav-link'}
            onClick={() => setActiveTab('saved')}>
            My Library <span className="saved-count">{favorites.length}</span>
          </button>
        </nav>
        <div className="top-note"><span className="live-dot" /> BOOKS FOR CURIOUS MINDS</div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><Sparkles size={14} /> YOUR NEXT CHAPTER STARTS HERE</div>
            <h1>Find the book<br />that <em>finds you.</em></h1>
            <p>Explore millions of books, uncover new perspectives, and build a reading list that feels distinctly yours.</p>
            <form className="search-box" onSubmit={event => {
              event.preventDefault()
              searchBooks()
            }}>
              <Search size={20} />
              <input value={query} onChange={event => setQuery(event.target.value)}
                placeholder="Search by title, author, or topic..." aria-label="Search books" />
              {query && <button type="button" className="clear-search" onClick={() => setQuery('')}><X size={16} /></button>}
              <button className="search-button" type="submit" disabled={loading}>
                {loading ? <LoaderCircle className="spin" size={18} /> : 'Explore books'}
                {!loading && <ArrowUpRight size={17} />}
              </button>
            </form>
            <div className="search-hints">
              <span>TRY:</span>
              {['Atomic Habits', 'Science', 'J. K. Rowling'].map(term =>
                <button key={term} onClick={() => {
                  setQuery(term)
                  searchBooks(term)
                }}>{term}</button>
              )}
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />
            <div className="book-stack">
              <div className="book book-back"><span>THE<br />CREATIVE<br />MIND</span></div>
              <div className="book book-middle"><span>THE<br />ART OF<br />THINKING</span></div>
              <div className="book book-front"><span>READ<br />BEYOND<br />LIMITS</span><i>INTELLIREADS EDITION</i></div>
            </div>
            <div className="art-caption"><Sparkles size={13} /> A WORLD OF STORIES</div>
          </div>
          <div className="hero-bottom">
            <span>01 / DISCOVER SOMETHING NEW</span>
            <span>KNOWLEDGE HAS NO FINISH LINE ↓</span>
          </div>
        </section>

        <section className="content-section">
          <div className="section-heading">
            <div>
              <div className="eyebrow muted"><span className="tiny-line" /> YOUR READING SPACE</div>
              <h2>{activeTab === 'saved' ? 'Your personal library' : searched ? 'Search discoveries' : 'A universe of books'}</h2>
              <p>{activeTab === 'saved'
                ? 'The stories and ideas you have saved for later.'
                : searched
                  ? `Exploring results for “${query}”`
                  : 'Start with a curiosity. Leave with a new perspective.'}</p>
            </div>
            <div className="section-tools">
              <button className="filter-button" onClick={() => { const nextSort = sort === 'relevance' ? 'newest' : 'relevance'; setSort(nextSort); if (query.trim().length >= 2) void searchBooks(query, nextSort) }}>
                <SlidersHorizontal size={16} />
                {sort === 'relevance' ? 'Most relevant' : 'Newest first'}
                <ChevronDown size={15} />
              </button>
            </div>
          </div>

          {error && <div className="message error-message">{error}</div>}

          {loading ? (
            <div className="loading-state"><LoaderCircle className="spin" size={30} /><span>Finding your next great read...</span></div>
          ) : visibleBooks.length > 0 ? (
            <div className="book-grid">
              {visibleBooks.map((book, index) => (
                <article className="book-card" key={book.id}>
                  <div className="cover-wrap" onClick={() => setSelectedBook(book)}>
                    {book.thumbnail
                      ? <img src={book.thumbnail} alt={`Cover of ${book.title}`} loading="lazy" />
                      : <div className="cover-placeholder"><BookOpen size={35} /><span>INTELLIREADS</span></div>}
                    <span className="book-index">{String(index + 1).padStart(2, '0')}</span>
                    <button className={isFavorite(book.id) ? 'favorite-button favorited' : 'favorite-button'}
                      aria-label={isFavorite(book.id) ? 'Remove from library' : 'Save to library'}
                      onClick={event => {
                        event.stopPropagation()
                        toggleFavorite(book)
                      }}>
                      <Heart size={17} fill={isFavorite(book.id) ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <div className="book-info">
                    <div className="book-category">{book.categories?.[0] || 'GENERAL'} </div>
                    <h3 onClick={() => setSelectedBook(book)}>{book.title}</h3>
                    <p className="book-author">{book.authors?.join(', ') || 'Unknown author'}</p>
                    <div className="book-meta">
                      {book.publishedDate && <span>{book.publishedDate.slice(0, 4)}</span>}
                      {book.averageRating && <span className="rating"><Star size={13} fill="currentColor" /> {book.averageRating.toFixed(1)}</span>}
                    </div>
                    <button className="details-link" onClick={() => setSelectedBook(book)}>Explore book <ArrowUpRight size={14} /></button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">{activeTab === 'saved' ? <Bookmark size={25} /> : <Compass size={25} />}</div>
              <h3>{activeTab === 'saved' ? 'Your library is waiting.' : 'Curiosity looks good on you.'}</h3>
              <p>{activeTab === 'saved'
                ? 'Save books you love and they will appear here.'
                : 'Search for a book, author, or subject to begin exploring.'}</p>
              {activeTab === 'saved' && <button onClick={() => setActiveTab('discover')}>Discover books <ArrowUpRight size={15} /></button>}
            </div>
          )}
        </section>

        {activeTab === 'discover' && featured.length > 0 && (
          <section className="featured-strip">
            <div><span className="eyebrow"><Sparkles size={13} /> EDITORIAL PICKLIST</span><h2>Worth a closer look.</h2></div>
            <p>Selected from your latest discoveries.</p>
          </section>
        )}
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#"><span className="brand-mark"><BookOpen size={18} /></span><span>intelli<span>reads</span></span></a>
        <span>DISCOVER SMARTER. READ BETTER.</span>
        <span>BOOK DATA POWERED BY OPEN LIBRARY</span>
      </footer>

      {selectedBook && (
        <div className="modal-backdrop" onClick={() => setSelectedBook(null)}>
          <section className="book-modal" role="dialog" aria-modal="true" aria-label="Book details"
            onClick={event => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedBook(null)}><X size={19} /></button>
            <div className="modal-cover">
              {selectedBook.thumbnail
                ? <img src={selectedBook.thumbnail} alt={`Cover of ${selectedBook.title}`} />
                : <BookMarked size={50} />}
            </div>
            <div className="modal-content">
              <div className="eyebrow muted">BOOK DETAILS</div>
              <h2>{selectedBook.title}</h2>
              {selectedBook.subtitle && <h3>{selectedBook.subtitle}</h3>}
              <p className="modal-author">{selectedBook.authors?.join(', ') || 'Unknown author'}</p>
              <p className="modal-description">{selectedBook.description?.replace(/<[^>]*>/g, '') || 'No description is available for this title.'}</p>
              <div className="detail-facts">
                {selectedBook.publisher && <span><b>Publisher</b>{selectedBook.publisher}</span>}
                {selectedBook.publishedDate && <span><b>Published</b>{selectedBook.publishedDate}</span>}
                {selectedBook.pageCount && <span><b>Pages</b>{selectedBook.pageCount}</span>}
                {selectedBook.language && <span><b>Language</b>{selectedBook.language.toUpperCase()}</span>}
                {selectedBook.isbn && <span><b>ISBN</b>{selectedBook.isbn}</span>}
              </div>
              <div className="modal-actions">
                <button className="search-button" onClick={() => toggleFavorite(selectedBook)}>
                  <Heart size={16} fill={isFavorite(selectedBook.id) ? 'currentColor' : 'none'} />
                  {isFavorite(selectedBook.id) ? 'Saved to library' : 'Save to library'}
                </button>
                {selectedBook.previewLink && <a href={selectedBook.previewLink} target="_blank" rel="noreferrer">Preview book <ArrowUpRight size={15} /></a>}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default App


