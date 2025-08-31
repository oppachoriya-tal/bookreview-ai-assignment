"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 Starting database seeding...');
    console.log('🧹 Clearing existing data...');
    await prisma.reviewHelpfulVote.deleteMany();
    await prisma.review.deleteMany();
    await prisma.favorite.deleteMany();
    await prisma.book.deleteMany();
    await prisma.user.deleteMany();
    console.log('👥 Creating sample users...');
    const users = await Promise.all([
        prisma.user.create({
            data: {
                email: 'john.doe@example.com',
                passwordHash: await bcryptjs_1.default.hash('password123', 10),
                password: 'password123',
                username: 'johndoe',
                name: 'John Doe',
                bio: 'Passionate reader and book reviewer. Love exploring different genres and sharing thoughts.',
                avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
                location: 'New York, NY',
                isVerified: true,
                isPremium: true,
            },
        }),
        prisma.user.create({
            data: {
                email: 'sarah.wilson@example.com',
                passwordHash: await bcryptjs_1.default.hash('password123', 10),
                password: 'password123',
                username: 'sarahwilson',
                name: 'Sarah Wilson',
                bio: 'Academic researcher and book lover. Specialized in science and technology literature.',
                avatarUrl: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
                location: 'Boston, MA',
                isVerified: true,
                isPremium: false,
            },
        }),
        prisma.user.create({
            data: {
                email: 'mike.chen@example.com',
                passwordHash: await bcryptjs_1.default.hash('password123', 10),
                password: 'password123',
                username: 'mikechen',
                name: 'Mike Chen',
                bio: 'Tech enthusiast and avid reader. Always looking for the next great book.',
                avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
                location: 'San Francisco, CA',
                isVerified: true,
                isPremium: true,
            },
        }),
        prisma.user.create({
            data: {
                email: 'emma.rodriguez@example.com',
                passwordHash: await bcryptjs_1.default.hash('password123', 10),
                password: 'password123',
                username: 'emmarodriguez',
                name: 'Emma Rodriguez',
                bio: 'Fiction lover and aspiring writer. Love getting lost in good stories.',
                avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face',
                location: 'Los Angeles, CA',
                isVerified: false,
                isPremium: false,
            },
        }),
        prisma.user.create({
            data: {
                email: 'david.kumar@example.com',
                passwordHash: await bcryptjs_1.default.hash('password123', 10),
                password: 'password123',
                username: 'davidkumar',
                name: 'David Kumar',
                bio: 'Mystery and thriller enthusiast. Love solving puzzles and uncovering secrets.',
                avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face',
                location: 'Chicago, IL',
                isVerified: true,
                isPremium: false,
            },
        }),
    ]);
    console.log(`✅ Created ${users.length} users`);
    console.log('📚 Creating sample books...');
    const academicBooks = await Promise.all([
        prisma.book.create({
            data: {
                title: 'The Art of Learning',
                author: 'Josh Waitzkin',
                isbn: '9780743277464',
                isbn13: '9780743277464',
                publisher: 'Free Press',
                publishedYear: 2007,
                genres: ['Academics', 'Self-Help', 'Education'],
                description: 'An extraordinary, proven approach to accelerated learning that takes readers from novice to expert in any field.',
                coverImageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop',
                pageCount: 288,
                language: 'English',
                bookFormat: 'Paperback',
                price: 15.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'How to Read a Book',
                author: 'Mortimer J. Adler',
                isbn: '9780671212094',
                isbn13: '9780671212094',
                publisher: 'Touchstone',
                publishedYear: 1972,
                genres: ['Academics', 'Education', 'Reference'],
                description: 'The classic guide to intelligent reading, updated for the modern era.',
                coverImageUrl: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=300&h=400&fit=crop',
                pageCount: 426,
                language: 'English',
                bookFormat: 'Paperback',
                price: 18.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'The Elements of Style',
                author: 'William Strunk Jr.',
                isbn: '9780205309023',
                isbn13: '9780205309023',
                publisher: 'Longman',
                publishedYear: 2000,
                genres: ['Academics', 'Writing', 'Reference'],
                description: 'The definitive guide to English writing style and grammar.',
                coverImageUrl: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=300&h=400&fit=crop',
                pageCount: 105,
                language: 'English',
                bookFormat: 'Paperback',
                price: 12.99,
                currency: 'USD',
            },
        }),
    ]);
    const technologyBooks = await Promise.all([
        prisma.book.create({
            data: {
                title: 'Clean Code',
                author: 'Robert C. Martin',
                isbn: '9780132350884',
                isbn13: '9780132350884',
                publisher: 'Prentice Hall',
                publishedYear: 2008,
                genres: ['Technology', 'Programming', 'Software Engineering'],
                description: 'A handbook of agile software craftsmanship with practical examples of clean code.',
                coverImageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=400&fit=crop',
                pageCount: 464,
                language: 'English',
                bookFormat: 'Paperback',
                price: 44.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'The Pragmatic Programmer',
                author: 'Andrew Hunt',
                isbn: '9780201616224',
                isbn13: '9780201616224',
                publisher: 'Addison-Wesley',
                publishedYear: 1999,
                genres: ['Technology', 'Programming', 'Career Development'],
                description: 'Your journey to mastery, from journeyman to master craftsman.',
                coverImageUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=300&h=400&fit=crop',
                pageCount: 352,
                language: 'English',
                bookFormat: 'Paperback',
                price: 49.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'Design Patterns',
                author: 'Erich Gamma',
                isbn: '9780201633610',
                isbn13: '9780201633610',
                publisher: 'Addison-Wesley',
                publishedYear: 1994,
                genres: ['Technology', 'Programming', 'Software Design'],
                description: 'Elements of Reusable Object-Oriented Software - the definitive guide to object-oriented design patterns.',
                coverImageUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=300&h=400&fit=crop',
                pageCount: 416,
                language: 'English',
                bookFormat: 'Hardcover',
                price: 54.99,
                currency: 'USD',
            },
        }),
    ]);
    const inspirationBooks = await Promise.all([
        prisma.book.create({
            data: {
                title: 'The Power of Now',
                author: 'Eckhart Tolle',
                isbn: '9781577314806',
                isbn13: '9781577314806',
                publisher: 'New World Library',
                publishedYear: 1997,
                genres: ['Inspiration', 'Self-Help', 'Spirituality'],
                description: 'A guide to spiritual enlightenment that shows readers how to free themselves from enslavement to the mind.',
                coverImageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=400&fit=crop',
                pageCount: 236,
                language: 'English',
                bookFormat: 'Paperback',
                price: 16.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'The Seven Habits of Highly Effective People',
                author: 'Stephen R. Covey',
                isbn: '9780743269513',
                isbn13: '9780743269513',
                publisher: 'Free Press',
                publishedYear: 1989,
                genres: ['Self-Help', 'Business', 'Personal Development'],
                description: 'Powerful lessons in personal change that have helped millions of people transform their lives.',
                coverImageUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=300&h=400&fit=crop',
                pageCount: 381,
                language: 'English',
                bookFormat: 'Paperback',
                price: 19.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'The Alchemist',
                author: 'Paulo Coelho',
                isbn: '9780062315007',
                isbn13: '9780062315007',
                publisher: 'HarperOne',
                publishedYear: 1988,
                genres: ['Inspiration', 'Fiction', 'Spirituality'],
                description: 'A magical story about following your dreams and listening to your heart.',
                coverImageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300&h=400&fit=crop',
                pageCount: 208,
                language: 'English',
                bookFormat: 'Paperback',
                price: 14.99,
                currency: 'USD',
            },
        }),
    ]);
    const scienceBooks = await Promise.all([
        prisma.book.create({
            data: {
                title: 'A Brief History of Time',
                author: 'Stephen Hawking',
                isbn: '9780553380163',
                isbn13: '9780553380163',
                publisher: 'Bantam',
                publishedYear: 1988,
                genres: ['Science', 'Physics', 'Cosmology'],
                description: 'From the Big Bang to Black Holes, a fascinating exploration of the universe.',
                coverImageUrl: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=300&h=400&fit=crop',
                pageCount: 256,
                language: 'English',
                bookFormat: 'Paperback',
                price: 17.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'The Selfish Gene',
                author: 'Richard Dawkins',
                isbn: '9780192860927',
                isbn13: '9780192860927',
                publisher: 'Oxford University Press',
                publishedYear: 1976,
                genres: ['Science', 'Biology', 'Evolution'],
                description: 'A revolutionary approach to evolutionary biology that explains the gene-centered view of evolution.',
                coverImageUrl: 'https://images.unsplash.com/photo-1530026405186-ed1f139313f7?w=300&h=400&fit=crop',
                pageCount: 360,
                language: 'English',
                bookFormat: 'Paperback',
                price: 21.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'Sapiens',
                author: 'Yuval Noah Harari',
                isbn: '9780062316097',
                isbn13: '9780062316097',
                publisher: 'Harper',
                publishedYear: 2015,
                genres: ['Science', 'History', 'Anthropology'],
                description: 'A groundbreaking narrative of humanity\'s creation and evolution that explores the ways in which biology and history have defined us.',
                coverImageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop',
                pageCount: 464,
                language: 'English',
                bookFormat: 'Paperback',
                price: 24.99,
                currency: 'USD',
            },
        }),
    ]);
    const adventureBooks = await Promise.all([
        prisma.book.create({
            data: {
                title: 'The Call of the Wild',
                author: 'Jack London',
                isbn: '9780141321059',
                isbn13: '9780141321059',
                publisher: 'Puffin',
                publishedYear: 1903,
                genres: ['Adventure', 'Fiction', 'Classic'],
                description: 'A classic adventure story about a dog named Buck who is stolen from his home and sold into service as a sled dog in Alaska.',
                coverImageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=400&fit=crop',
                pageCount: 160,
                language: 'English',
                bookFormat: 'Paperback',
                price: 9.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'Treasure Island',
                author: 'Robert Louis Stevenson',
                isbn: '9780141321004',
                isbn13: '9780141321004',
                publisher: 'Puffin',
                publishedYear: 1883,
                genres: ['Adventure', 'Fiction', 'Classic'],
                description: 'A classic adventure novel about pirates, treasure maps, and the high seas.',
                coverImageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300&h=400&fit=crop',
                pageCount: 272,
                language: 'English',
                bookFormat: 'Paperback',
                price: 12.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'Into the Wild',
                author: 'Jon Krakauer',
                isbn: '9780385486804',
                isbn13: '9780385486804',
                publisher: 'Anchor',
                publishedYear: 1996,
                genres: ['Adventure', 'Non-Fiction', 'Biography'],
                description: 'The true story of Christopher McCandless, who gave up everything to live in the Alaskan wilderness.',
                coverImageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=400&fit=crop',
                pageCount: 207,
                language: 'English',
                bookFormat: 'Paperback',
                price: 15.99,
                currency: 'USD',
            },
        }),
    ]);
    const mysteryBooks = await Promise.all([
        prisma.book.create({
            data: {
                title: 'The Girl with the Dragon Tattoo',
                author: 'Stieg Larsson',
                isbn: '9780307454541',
                isbn13: '9780307454541',
                publisher: 'Vintage',
                publishedYear: 2005,
                genres: ['Mystery', 'Thriller', 'Crime'],
                description: 'A gripping mystery about a journalist and a computer hacker investigating a 40-year-old disappearance.',
                coverImageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop',
                pageCount: 672,
                language: 'English',
                bookFormat: 'Paperback',
                price: 16.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'Gone Girl',
                author: 'Gillian Flynn',
                isbn: '9780307588364',
                isbn13: '9780307588364',
                publisher: 'Crown',
                publishedYear: 2012,
                genres: ['Mystery', 'Thriller', 'Psychological'],
                description: 'A psychological thriller about a woman who disappears on her fifth wedding anniversary.',
                coverImageUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300&h=400&fit=crop',
                pageCount: 432,
                language: 'English',
                bookFormat: 'Paperback',
                price: 18.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'The Da Vinci Code',
                author: 'Dan Brown',
                isbn: '9780307474278',
                isbn13: '9780307474278',
                publisher: 'Anchor',
                publishedYear: 2003,
                genres: ['Mystery', 'Thriller', 'Conspiracy'],
                description: 'A fast-paced thriller that combines art, religion, and conspiracy theories.',
                coverImageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop',
                pageCount: 509,
                language: 'English',
                bookFormat: 'Paperback',
                price: 17.99,
                currency: 'USD',
            },
        }),
    ]);
    const fictionBooks = await Promise.all([
        prisma.book.create({
            data: {
                title: '1984',
                author: 'George Orwell',
                isbn: '9780451524935',
                isbn13: '9780451524935',
                publisher: 'Signet',
                publishedYear: 1949,
                genres: ['Fiction', 'Dystopian', 'Classic'],
                description: 'A dystopian novel about totalitarianism and surveillance society.',
                coverImageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop',
                pageCount: 328,
                language: 'English',
                bookFormat: 'Paperback',
                price: 9.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'The Great Gatsby',
                author: 'F. Scott Fitzgerald',
                isbn: '9780743273565',
                isbn13: '9780743273565',
                publisher: 'Scribner',
                publishedYear: 1925,
                genres: ['Fiction', 'Classic', 'Romance'],
                description: 'A classic American novel about the Jazz Age and the American Dream.',
                coverImageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=400&fit=crop',
                pageCount: 180,
                language: 'English',
                bookFormat: 'Paperback',
                price: 11.99,
                currency: 'USD',
            },
        }),
        prisma.book.create({
            data: {
                title: 'To Kill a Mockingbird',
                author: 'Harper Lee',
                isbn: '9780446310789',
                isbn13: '9780446310789',
                publisher: 'Grand Central',
                publishedYear: 1960,
                genres: ['Fiction', 'Classic', 'Drama'],
                description: 'A powerful story about racial injustice and the loss of innocence in the American South.',
                coverImageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop',
                pageCount: 376,
                language: 'English',
                bookFormat: 'Paperback',
                price: 13.99,
                currency: 'USD',
            },
        }),
    ]);
    const allBooks = [
        ...academicBooks,
        ...technologyBooks,
        ...inspirationBooks,
        ...scienceBooks,
        ...adventureBooks,
        ...mysteryBooks,
        ...fictionBooks,
    ];
    console.log(`✅ Created ${allBooks.length} books across all categories`);
    console.log('📝 Creating sample reviews...');
    const reviews = [];
    for (let i = 0; i < allBooks.length; i++) {
        const book = allBooks[i];
        const user = users[i % users.length];
        const review = await prisma.review.create({
            data: {
                bookId: book.id,
                userId: user.id,
                rating: Math.floor(Math.random() * 3) + 3,
                title: `Great ${book.genres[0]} book!`,
                text: `This is an excellent book about ${book.genres[0].toLowerCase()}. I highly recommend it to anyone interested in this topic. The author does a fantastic job of explaining complex concepts in an accessible way.`,
                isSpoiler: false,
                helpfulVotes: Math.floor(Math.random() * 10),
                totalVotes: Math.floor(Math.random() * 20) + 10,
            },
        });
        reviews.push(review);
    }
    console.log(`✅ Created ${reviews.length} reviews`);
    console.log('❤️ Creating sample favorites...');
    const favorites = [];
    for (let i = 0; i < allBooks.length; i++) {
        const book = allBooks[i];
        const user = users[i % users.length];
        if (Math.random() > 0.5) {
            const favorite = await prisma.favorite.create({
                data: {
                    bookId: book.id,
                    userId: user.id,
                    notes: `Added to my ${book.genres[0].toLowerCase()} collection`,
                },
            });
            favorites.push(favorite);
        }
    }
    console.log(`✅ Created ${favorites.length} favorites`);
    console.log('🎉 Database seeding completed successfully!');
    console.log(`📊 Summary:`);
    console.log(`   - Users: ${users.length}`);
    console.log(`   - Books: ${allBooks.length}`);
    console.log(`   - Reviews: ${reviews.length}`);
    console.log(`   - Favorites: ${favorites.length}`);
}
main()
    .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map