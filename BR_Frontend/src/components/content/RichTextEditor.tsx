import React, { useState, useRef, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import {
  BoldIcon,
  ItalicIcon,
  UnderlineIcon,
  StrikethroughIcon,
  ListBulletIcon,
  ListNumberedIcon,
  QuoteIcon,
  CodeIcon,
  LinkIcon,
  ImageIcon,
  VideoIcon,
  DocumentIcon,
  TableIcon,
  AlignLeftIcon,
  AlignCenterIcon,
  AlignRightIcon,
  AlignJustifyIcon,
  UndoIcon,
  RedoIcon,
  EyeIcon,
  EyeSlashIcon,
  CheckIcon,
  XMarkIcon,
  PlusIcon,
  TrashIcon,
  PencilIcon,
  CogIcon
} from '@heroicons/react/24/outline';
import mediaService from '@/services/mediaService';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  readOnly?: boolean;
  showToolbar?: boolean;
  showMediaLibrary?: boolean;
  showSEO?: boolean;
  maxLength?: number;
  onSave?: (content: string) => void;
  onPreview?: (content: string) => void;
}

interface EditorState {
  isBold: boolean;
  isItalic: boolean;
  isUnderline: boolean;
  isStrikethrough: boolean;
  isList: boolean;
  isNumberedList: boolean;
  isQuote: boolean;
  isCode: boolean;
  alignment: 'left' | 'center' | 'right' | 'justify';
  fontSize: string;
  fontFamily: string;
  textColor: string;
  backgroundColor: string;
}

interface MediaItem {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  size: number;
  thumbnailUrl?: string;
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Start writing your content...',
  className = '',
  readOnly = false,
  showToolbar = true,
  showMediaLibrary = true,
  showSEO = true,
  maxLength,
  onSave,
  onPreview
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [showSEOModal, setShowSEOModal] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showTableModal, setShowTableModal] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const [seoData, setSeoData] = useState({
    title: '',
    description: '',
    keywords: '',
    ogImage: ''
  });
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [isUploading, setIsUploading] = useState(false);

  const { control, handleSubmit, reset, formState: { errors } } = useForm();

  // Editor state
  const [editorState, setEditorState] = useState<EditorState>({
    isBold: false,
    isItalic: false,
    isUnderline: false,
    isStrikethrough: false,
    isList: false,
    isNumberedList: false,
    isQuote: false,
    isCode: false,
    alignment: 'left',
    fontSize: '16px',
    fontFamily: 'Arial',
    textColor: '#000000',
    backgroundColor: '#ffffff'
  });

  // Initialize editor content
  useEffect(() => {
    if (editorRef.current && value !== editorRef.current.innerHTML) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  // Focus management
  useEffect(() => {
    if (isFocused && editorRef.current) {
      editorRef.current.focus();
    }
  }, [isFocused]);

  // Handle content changes
  const handleContentChange = () => {
    if (editorRef.current) {
      const content = editorRef.current.innerHTML;
      onChange(content);
    }
  };

  // Handle focus and blur
  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleBlur = () => {
    setIsFocused(false);
    handleContentChange();
  };

  // Handle selection change
  const handleSelectionChange = () => {
    if (window.getSelection) {
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) {
        setSelectedText(selection.toString());
      } else {
        setSelectedText('');
      }
    }
  };

  // Text formatting commands
  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    handleContentChange();
  };

  // Toggle text formatting
  const toggleFormat = (format: keyof EditorState) => {
    const newState = { ...editorState };
    newState[format] = !newState[format];
    setEditorState(newState);

    switch (format) {
      case 'isBold':
        execCommand('bold');
        break;
      case 'isItalic':
        execCommand('italic');
        break;
      case 'isUnderline':
        execCommand('underline');
        break;
      case 'isStrikethrough':
        execCommand('strikethrough');
        break;
      case 'isList':
        execCommand('insertUnorderedList');
        break;
      case 'isNumberedList':
        execCommand('insertOrderedList');
        break;
      case 'isQuote':
        execCommand('formatBlock', '<blockquote>');
        break;
      case 'isCode':
        execCommand('formatBlock', '<pre>');
        break;
    }
  };

  // Set text alignment
  const setAlignment = (alignment: EditorState['alignment']) => {
    setEditorState(prev => ({ ...prev, alignment }));
    execCommand('justifyLeft');
    switch (alignment) {
      case 'center':
        execCommand('justifyCenter');
        break;
      case 'right':
        execCommand('justifyRight');
        break;
      case 'justify':
        execCommand('justifyFull');
        break;
    }
  };

  // Insert link
  const insertLink = () => {
    if (linkUrl && linkText) {
      execCommand('createLink', linkUrl);
      setShowLinkModal(false);
      setLinkUrl('');
      setLinkText('');
    }
  };

  // Insert image
  const insertImage = (url: string, alt: string = '') => {
    execCommand('insertImage', url);
    // Set alt text if provided
    if (alt) {
      const img = editorRef.current?.querySelector('img:last-child');
      if (img) {
        img.setAttribute('alt', alt);
      }
    }
  };

  // Insert table
  const insertTable = (rows: number, cols: number) => {
    let tableHTML = '<table border="1" style="border-collapse: collapse; width: 100%;">';
    for (let i = 0; i < rows; i++) {
      tableHTML += '<tr>';
      for (let j = 0; j < cols; j++) {
        tableHTML += '<td style="padding: 8px; border: 1px solid #ddd;">&nbsp;</td>';
      }
      tableHTML += '</tr>';
    }
    tableHTML += '</table>';
    
    execCommand('insertHTML', tableHTML);
    setShowTableModal(false);
  };

  // Media library functions
  const openMediaLibrary = async () => {
    try {
      // Fetch media items (this would be replaced with actual API call)
      const mockMedia: MediaItem[] = [
        {
          id: '1',
          url: 'https://via.placeholder.com/300x200',
          filename: 'placeholder-image.jpg',
          mimeType: 'image/jpeg',
          size: 1024 * 1024,
          thumbnailUrl: 'https://via.placeholder.com/150x100'
        }
      ];
      setMediaItems(mockMedia);
      setShowMediaModal(true);
    } catch (error) {
      console.error('Failed to load media library:', error);
    }
  };

  // File upload handling
  const handleFileUpload = async (files: FileList) => {
    setIsUploading(true);
    const fileArray = Array.from(files);
    
    try {
      for (const file of fileArray) {
        const validation = mediaService.validateFile(file);
        if (!validation.isValid) {
          alert(`File ${file.name}: ${validation.errors.join(', ')}`);
          continue;
        }

        await mediaService.uploadFile(
          file,
          { title: file.name },
          [],
          [],
          (progress) => {
            setUploadProgress(prev => ({
              ...prev,
              [file.name]: progress.percentage
            }));
          }
        );
      }
      
      // Refresh media library
      openMediaLibrary();
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
      setUploadProgress({});
    }
  };

  // Word count calculation
  const getWordCount = () => {
    if (editorRef.current) {
      const text = editorRef.current.textContent || '';
      return text.trim().split(/\s+/).filter(word => word.length > 0).length;
    }
    return 0;
  };

  // Character count calculation
  const getCharCount = () => {
    if (editorRef.current) {
      return (editorRef.current.textContent || '').length;
    }
    return 0;
  };

  // Reading time estimation
  const getReadingTime = () => {
    const words = getWordCount();
    const wordsPerMinute = 200;
    const minutes = Math.ceil(words / wordsPerMinute);
    return minutes;
  };

  // Save content
  const handleSave = () => {
    if (onSave) {
      onSave(value);
    }
  };

  // Preview content
  const handlePreview = () => {
    if (onPreview) {
      onPreview(value);
    }
  };

  // Undo/Redo
  const handleUndo = () => {
    execCommand('undo');
  };

  const handleRedo = () => {
    execCommand('redo');
  };

  // Clear formatting
  const clearFormatting = () => {
    execCommand('removeFormat');
    setEditorState({
      isBold: false,
      isItalic: false,
      isUnderline: false,
      isStrikethrough: false,
      isList: false,
      isNumberedList: false,
      isQuote: false,
      isCode: false,
      alignment: 'left',
      fontSize: '16px',
      fontFamily: 'Arial',
      textColor: '#000000',
      backgroundColor: '#ffffff'
    });
  };

  return (
    <div className={`rich-text-editor ${className}`}>
      {/* Toolbar */}
      {showToolbar && (
        <div className="bg-white border border-gray-300 rounded-t-lg p-2 flex flex-wrap items-center gap-1">
          {/* Text Formatting */}
          <div className="flex items-center gap-1 border-r border-gray-300 pr-2">
            <button
              type="button"
              onClick={() => toggleFormat('isBold')}
              className={`p-2 rounded hover:bg-gray-100 ${editorState.isBold ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
              title="Bold"
            >
              <BoldIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleFormat('isItalic')}
              className={`p-2 rounded hover:bg-gray-100 ${editorState.isItalic ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
              title="Italic"
            >
              <ItalicIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleFormat('isUnderline')}
              className={`p-2 rounded hover:bg-gray-100 ${editorState.isUnderline ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
              title="Underline"
            >
              <UnderlineIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleFormat('isStrikethrough')}
              className={`p-2 rounded hover:bg-gray-100 ${editorState.isStrikethrough ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
              title="Strikethrough"
            >
              <StrikethroughIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Lists and Blocks */}
          <div className="flex items-center gap-1 border-r border-gray-300 pr-2">
            <button
              type="button"
              onClick={() => toggleFormat('isList')}
              className={`p-2 rounded hover:bg-gray-100 ${editorState.isList ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
              title="Bullet List"
            >
              <ListBulletIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleFormat('isNumberedList')}
              className={`p-2 rounded hover:bg-gray-100 ${editorState.isNumberedList ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
              title="Numbered List"
            >
              <ListNumberedIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleFormat('isQuote')}
              className={`p-2 rounded hover:bg-gray-100 ${editorState.isQuote ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
              title="Quote"
            >
              <QuoteIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => toggleFormat('isCode')}
              className={`p-2 rounded hover:bg-gray-100 ${editorState.isCode ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
              title="Code Block"
            >
              <CodeIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Alignment */}
          <div className="flex items-center gap-1 border-r border-gray-300 pr-2">
            <button
              type="button"
              onClick={() => setAlignment('left')}
              className={`p-2 rounded hover:bg-gray-100 ${editorState.alignment === 'left' ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
              title="Align Left"
            >
              <AlignLeftIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAlignment('center')}
              className={`p-2 rounded hover:bg-gray-100 ${editorState.alignment === 'center' ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
              title="Align Center"
            >
              <AlignCenterIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAlignment('right')}
              className={`p-2 rounded hover:bg-gray-100 ${editorState.alignment === 'right' ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
              title="Align Right"
            >
              <AlignRightIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAlignment('justify')}
              className={`p-2 rounded hover:bg-gray-100 ${editorState.alignment === 'justify' ? 'bg-blue-100 text-blue-600' : 'text-gray-600'}`}
              title="Justify"
            >
              <AlignJustifyIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Insert Elements */}
          <div className="flex items-center gap-1 border-r border-gray-300 pr-2">
            <button
              type="button"
              onClick={() => setShowLinkModal(true)}
              className="p-2 rounded hover:bg-gray-100 text-gray-600"
              title="Insert Link"
            >
              <LinkIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={openMediaLibrary}
              className="p-2 rounded hover:bg-gray-100 text-gray-600"
              title="Insert Image"
            >
              <ImageIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowTableModal(true)}
              className="p-2 rounded hover:bg-gray-100 text-gray-600"
              title="Insert Table"
            >
              <TableIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 border-r border-gray-300 pr-2">
            <button
              type="button"
              onClick={handleUndo}
              className="p-2 rounded hover:bg-gray-100 text-gray-600"
              title="Undo"
            >
              <UndoIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              className="p-2 rounded hover:bg-gray-100 text-gray-600"
              title="Redo"
            >
              <RedoIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={clearFormatting}
              className="p-2 rounded hover:bg-gray-100 text-gray-600"
              title="Clear Formatting"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Additional Tools */}
          <div className="flex items-center gap-1">
            {showSEO && (
              <button
                type="button"
                onClick={() => setShowSEOModal(true)}
                className="p-2 rounded hover:bg-gray-100 text-gray-600"
                title="SEO Settings"
              >
                <CogIcon className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handlePreview}
              className="p-2 rounded hover:bg-gray-100 text-gray-600"
              title="Preview"
            >
              <EyeIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="p-2 rounded bg-blue-600 text-white hover:bg-blue-700"
              title="Save"
            >
              <CheckIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Editor Content */}
      <div
        ref={editorRef}
        contentEditable={!readOnly}
        className={`min-h-[300px] p-4 border border-gray-300 rounded-b-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
          readOnly ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'
        }`}
        placeholder={placeholder}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onInput={handleContentChange}
        onSelect={handleSelectionChange}
        onKeyUp={handleContentChange}
        onPaste={handleContentChange}
        suppressContentEditableWarning
      />

      {/* Editor Stats */}
      <div className="mt-2 flex items-center justify-between text-sm text-gray-500">
        <div className="flex items-center gap-4">
          <span>Words: {getWordCount()}</span>
          <span>Characters: {getCharCount()}</span>
          <span>Reading time: ~{getReadingTime()} min</span>
        </div>
        {maxLength && (
          <span className={getCharCount() > maxLength ? 'text-red-500' : ''}>
            {getCharCount()}/{maxLength}
          </span>
        )}
      </div>

      {/* Link Modal */}
      {showLinkModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Insert Link</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Link Text</label>
                <input
                  type="text"
                  value={linkText}
                  onChange={(e) => setLinkText(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Link text..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">URL</label>
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://..."
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={insertLink}
                disabled={!linkUrl || !linkText}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                Insert Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table Modal */}
      {showTableModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Insert Table</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Rows</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    defaultValue="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Columns</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    defaultValue="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                type="button"
                onClick={() => setShowTableModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => insertTable(3, 3)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Insert Table
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Media Library Modal */}
      {showMediaModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Media Library</h3>
              <button
                onClick={() => setShowMediaModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            {/* Upload Section */}
            <div className="mb-6 p-4 border border-gray-200 rounded-lg">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Upload New Media</h4>
              <div className="flex items-center gap-4">
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*,audio/*,.pdf"
                  onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                {isUploading && (
                  <div className="text-sm text-gray-600">
                    Uploading... {Object.values(uploadProgress).reduce((a, b) => a + b, 0) / Object.keys(uploadProgress).length}%
                  </div>
                )}
              </div>
            </div>

            {/* Media Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {mediaItems.map((item) => (
                <div
                  key={item.id}
                  className="border border-gray-200 rounded-lg p-2 cursor-pointer hover:border-blue-500"
                  onClick={() => {
                    insertImage(item.url, item.filename);
                    setShowMediaModal(false);
                  }}
                >
                  <div className="aspect-square bg-gray-100 rounded mb-2 flex items-center justify-center">
                    {mediaService.isImage(item.mimeType) ? (
                      <img
                        src={item.thumbnailUrl || item.url}
                        alt={item.filename}
                        className="w-full h-full object-cover rounded"
                      />
                    ) : (
                      <div className="text-2xl">{mediaService.getFileTypeIcon(item.mimeType)}</div>
                    )}
                  </div>
                  <div className="text-xs text-gray-600 truncate" title={item.filename}>
                    {item.filename}
                  </div>
                  <div className="text-xs text-gray-500">
                    {mediaService.formatFileSize(item.size)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SEO Modal */}
      {showSEOModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">SEO Settings</h3>
              <button
                onClick={() => setShowSEOModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">SEO Title</label>
                <input
                  type="text"
                  value={seoData.title}
                  onChange={(e) => setSeoData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="SEO optimized title..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Recommended length: 50-60 characters
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Meta Description</label>
                <textarea
                  value={seoData.description}
                  onChange={(e) => setSeoData(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Brief description for search engines..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Recommended length: 150-160 characters
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Keywords</label>
                <input
                  type="text"
                  value={seoData.keywords}
                  onChange={(e) => setSeoData(prev => ({ ...prev, keywords: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="keyword1, keyword2, keyword3..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Separate keywords with commas
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">OG Image</label>
                <input
                  type="url"
                  value={seoData.ogImage}
                  onChange={(e) => setSeoData(prev => ({ ...prev, ogImage: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Image for social media sharing (1200x630px recommended)
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                type="button"
                onClick={() => setShowSEOModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setShowSEOModal(false)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Save SEO Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RichTextEditor;
