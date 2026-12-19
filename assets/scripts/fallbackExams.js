(function (global) {
  const catalog = [
    {
      id: 'tin-hoc-chuyen-can',
      title: 'Bài kiểm tra trắc nghiệm Tin học',
      subject: 'Tin học',
      description:
        'Bài kiểm tra gồm 10 câu hỏi trắc nghiệm về vai trò của máy tính, thông tin trên web, tổ chức cây thư mục và soạn thảo văn bản Word. Thang điểm 10.',
      durationMinutes: 10,
      questionCount: 10,
      passingScore: 5,
      filePath: 'assets/bai-kiem-tra/tin-hoc-chuyen-can.json'
    },
    {
      id: 'demo-html-css-js',
      title: 'Kiểm tra chuyên cần 01: Nền tảng HTML, CSS & JS',
      subject: 'Thiết kế Web',
      description:
        'Bài kiểm tra trắc nghiệm đánh giá chuyên cần gồm 10 câu hỏi về HTML5, CSS Box Model, Flexbox và JavaScript cơ bản. Thang điểm 10.',
      durationMinutes: 10,
      questionCount: 10,
      passingScore: 5,
      filePath: 'assets/demo.json'
    },
    {
      id: 'chuyen-can-js-dom-02',
      title: 'Kiểm tra chuyên cần 02: JavaScript, DOM & Bất đồng bộ',
      subject: 'Lập trình Web',
      description:
        'Đánh giá kiến thức thao tác DOM, sự kiện, mảng và bất đồng bộ với Fetch API trong JavaScript. Thang điểm 10.',
      durationMinutes: 8,
      questionCount: 8,
      passingScore: 5,
      filePath: 'assets/bai-kiem-tra/de-chuyen-can-02.json'
    }
  ];

  const examsByPath = {
    'assets/bai-kiem-tra/tin-hoc-chuyen-can.json': {
      id: 'tin-hoc-chuyen-can',
      title: 'Bài kiểm tra trắc nghiệm Tin học',
      subject: 'Tin học',
      description:
        'Bài kiểm tra gồm 10 câu hỏi trắc nghiệm về vai trò của máy tính, thông tin trên web, tổ chức cây thư mục và soạn thảo văn bản Word. Thang điểm 10.',
      durationMinutes: 10,
      passingScore: 5,
      settings: {
        allowShuffleQuestions: true,
        allowShuffleOptions: true,
        warningThresholdSeconds: 60
      },
      questions: [
        {
          id: 'th1',
          type: 'single',
          content: 'Công việc nào sau đây máy tính có thể hỗ trợ con người thực hiện nhanh chóng và hiệu quả?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Tạo văn bản, tính toán, xem phim.' },
            { id: 'b', text: 'Tự nấu cơm và quét nhà.' },
            { id: 'c', text: 'Thay thế hoàn toàn việc tập thể dục.' },
            { id: 'd', text: 'Tự động trồng cây ngoài vườn.' }
          ],
          correctOptionId: 'a',
          explanation:
            'Máy tính hỗ trợ xử lý thông tin như soạn thảo văn bản, tính toán và giải trí (xem phim, nghe nhạc); không tự làm các việc chân tay ngoài đời thực.'
        },
        {
          id: 'th2',
          type: 'single',
          content: 'Trong học tập, máy tính giúp em thực hiện công việc nào sau đây hiệu quả hơn?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Tìm tài liệu, học ngoại ngữ, soạn văn bản.' },
            { id: 'b', text: 'Tự động làm thay mọi bài tập về nhà.' },
            { id: 'c', text: 'Thay thế hoàn toàn thầy cô giáo.' },
            { id: 'd', text: 'Tự đi mua đồ dùng học tập.' }
          ],
          correctOptionId: 'a',
          explanation:
            'Máy tính là công cụ hỗ trợ tìm kiếm tài liệu, luyện học ngoại ngữ và soạn thảo văn bản học tập nhanh chóng, hiệu quả.'
        },
        {
          id: 'th3',
          type: 'single',
          content: 'Thông tin trên một trang web (website) thường có đặc điểm gì?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Chỉ có toàn chữ viết, không có hình ảnh.' },
            { id: 'b', text: 'Kết hợp văn bản, hình ảnh, âm thanh, video.' },
            { id: 'c', text: 'Không bao giờ thay đổi hay cập nhật.' },
            { id: 'd', text: 'Chỉ đọc được khi không kết nối mạng.' }
          ],
          correctOptionId: 'b',
          explanation:
            'Trang web thường trình bày thông tin đa phương tiện gồm văn bản, hình ảnh, âm thanh, video và có thể cập nhật thường xuyên.'
        },
        {
          id: 'th4',
          type: 'single',
          content:
            'Để tìm nhanh bài viết theo chủ đề ngay trên một trang web có nhiều tin tức, em sử dụng công cụ nào?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Nút đóng cửa sổ trình duyệt.' },
            { id: 'b', text: 'Ô tìm kiếm (biểu tượng kính lúp).' },
            { id: 'c', text: 'Nút tải lại trang.' },
            { id: 'd', text: 'Thanh cuộn ngang.' }
          ],
          correctOptionId: 'b',
          explanation:
            'Ô tìm kiếm (thường có biểu tượng kính lúp) giúp nhập từ khóa để tìm nhanh bài viết theo chủ đề trên trang web.'
        },
        {
          id: 'th5',
          type: 'single',
          content:
            'Trước khi mua một quyển sách tham khảo, em tìm hiểu thông tin về tên sách, tác giả, nội dung và giá bán. Điều đó cho thấy thông tin có vai trò gì?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Giúp giải quyết vấn đề, ra quyết định đúng.' },
            { id: 'b', text: 'Chỉ để trang trí cho đẹp.' },
            { id: 'c', text: 'Không ảnh hưởng gì đến quyết định.' },
            { id: 'd', text: 'Làm việc mua sách mất thời gian hơn.' }
          ],
          correctOptionId: 'a',
          explanation:
            'Nắm được thông tin đầy đủ giúp con người hiểu rõ vấn đề và đưa ra quyết định lựa chọn chính xác, phù hợp.'
        },
        {
          id: 'th6',
          type: 'single',
          content:
            'Bạn An muốn sắp xếp các tệp bài tập Tin học, Toán, Tiếng Việt lớp 5 vào máy tính. Cách tổ chức cây thư mục nào sau đây là hợp lí nhất?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Lưu tất cả vào chung một thư mục.' },
            { id: 'b', text: 'Tạo thư mục Lop 5, bên trong có các thư mục con Tin hoc, Toan, Tieng Viet.' },
            { id: 'c', text: 'Tạo 100 thư mục không đặt tên rõ ràng.' },
            { id: 'd', text: 'Đổi tên tệp thành số thứ tự rồi để chung.' }
          ],
          correctOptionId: 'b',
          explanation:
            'Chia thư mục cha Lop 5 và các thư mục con theo từng môn học giúp phân loại rõ ràng, dễ quản lí và tìm kiếm.'
        },
        {
          id: 'th7',
          type: 'single',
          content: 'Lợi ích của việc tổ chức cây thư mục khoa học, hợp lí trên máy tính là gì?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Giúp tìm kiếm, quản lí tệp nhanh chóng.' },
            { id: 'b', text: 'Làm tăng dung lượng bộ nhớ máy tính.' },
            { id: 'c', text: 'Giúp máy tính không bao giờ mất điện.' },
            { id: 'd', text: 'Tự động sửa lỗi chính tả cho các tệp.' }
          ],
          correctOptionId: 'a',
          explanation:
            'Cây thư mục khoa học giúp người dùng dễ dàng lưu trữ ngăn nắp và tìm lại tệp tin nhanh chóng khi cần.'
        },
        {
          id: 'th8',
          type: 'single',
          content:
            'Để chèn một hình ảnh từ máy tính vào văn bản trong phần mềm soạn thảo Word, em thực hiện thao tác nào?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Home -> Font.' },
            { id: 'b', text: 'Insert -> Pictures.' },
            { id: 'c', text: 'View -> Zoom.' },
            { id: 'd', text: 'File -> Print.' }
          ],
          correctOptionId: 'b',
          explanation:
            'Trong Microsoft Word, thẻ Insert chứa nhóm lệnh Pictures dùng để chèn hình ảnh vào tài liệu.'
        },
        {
          id: 'th9',
          type: 'single',
          content:
            'Trong Word, để thay đổi kích thước hình ảnh mà không làm méo hình, em kéo thả ở vị trí nào trên khung ảnh?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Kéo các nút tròn ở 4 góc ảnh.' },
            { id: 'b', text: 'Kéo nút ở cạnh trên của ảnh.' },
            { id: 'c', text: 'Kéo nút ở cạnh trái của ảnh.' },
            { id: 'd', text: 'Nháy nút phải rồi chọn Delete.' }
          ],
          correctOptionId: 'a',
          explanation:
            'Kéo các nút tròn ở 4 góc ảnh giúp phóng to hoặc thu nhỏ đồng thời cả chiều rộng và chiều cao theo đúng tỉ lệ gốc, tránh bị méo hình.'
        },
        {
          id: 'th10',
          type: 'single',
          content: 'Trong Word, công cụ Highlight (Text Highlight Color) dùng để làm gì?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Thay đổi phông chữ.' },
            { id: 'b', text: 'Căn giữa đoạn văn bản.' },
            { id: 'c', text: 'Tô màu nền nổi bật cho chữ.' },
            { id: 'd', text: 'Chèn bảng vào văn bản.' }
          ],
          correctOptionId: 'c',
          explanation:
            'Text Highlight Color dùng để tô màu nền đánh dấu phần chữ quan trọng tương tự như dùng bút dạ quang.'
        }
      ]
    },
    'assets/demo.json': {
      id: 'demo-html-css-js',
      title: 'Kiểm tra chuyên cần 01: Nền tảng HTML, CSS & JS',
      subject: 'Thiết kế Web',
      description:
        'Bài kiểm tra trắc nghiệm đánh giá chuyên cần gồm 10 câu hỏi về HTML5, CSS Box Model, Flexbox và JavaScript cơ bản. Thang điểm 10.',
      durationMinutes: 10,
      passingScore: 5,
      settings: {
        allowShuffleQuestions: true,
        allowShuffleOptions: true,
        warningThresholdSeconds: 60
      },
      questions: [
        {
          id: 'q1',
          type: 'single',
          content:
            'Thẻ HTML nào dùng để khai báo tiêu đề chính quan trọng nhất trên trang web theo chuẩn ngữ nghĩa (Semantic HTML)?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: '<header>' },
            { id: 'b', text: '<h1>' },
            { id: 'c', text: '<title>' },
            { id: 'd', text: '<strong>' }
          ],
          correctOptionId: 'b',
          explanation:
            'Thẻ <h1> đại diện cho tiêu đề cấp cao nhất trong nội dung trang, còn <title> chỉ hiển thị trên tab trình duyệt.'
        },
        {
          id: 'q2',
          type: 'single',
          content: 'Thuộc tính CSS nào quy định màu chữ (foreground color) của phần tử?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'font-color' },
            { id: 'b', text: 'text-color' },
            { id: 'c', text: 'color' },
            { id: 'd', text: 'background-color' }
          ],
          correctOptionId: 'c',
          explanation:
            'CSS sử dụng thuộc tính `color` để thiết lập màu cho chữ; không tồn tại `font-color` hay `text-color`.'
        },
        {
          id: 'q3',
          type: 'single',
          content:
            'Quan sát sơ đồ CSS Box Model dưới đây. Lớp nằm ngay bên trong `border` và bao quanh `content` là gì?',
          image: 'assets/public/box-model.svg',
          points: 1,
          options: [
            { id: 'a', text: 'margin' },
            { id: 'b', text: 'padding' },
            { id: 'c', text: 'outline' },
            { id: 'd', text: 'gap' }
          ],
          correctOptionId: 'b',
          explanation:
            'Thứ tự từ trong ra ngoài của CSS Box Model là: content -> padding -> border -> margin.'
        },
        {
          id: 'q4',
          type: 'single',
          content:
            'Khi đặt `box-sizing: border-box;` cho phần tử có `width: 200px`, `padding: 20px` và `border: 5px solid`, tổng chiều rộng hiển thị thực tế của hộp là bao nhiêu?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: '200px' },
            { id: 'b', text: '225px' },
            { id: 'c', text: '240px' },
            { id: 'd', text: '250px' }
          ],
          correctOptionId: 'a',
          explanation:
            'Với `box-sizing: border-box`, giá trị `width` đã bao gồm cả `content`, `padding` và `border`, nên tổng chiều rộng vẫn là 200px.'
        },
        {
          id: 'q5',
          type: 'single',
          content:
            'Trong CSS Flexbox, thuộc tính nào căn chỉnh các phần tử con dọc theo trục chính (main axis)?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'align-items' },
            { id: 'b', text: 'justify-content' },
            { id: 'c', text: 'flex-wrap' },
            { id: 'd', text: 'place-self' }
          ],
          correctOptionId: 'b',
          explanation:
            '`justify-content` căn chỉnh theo trục chính (main axis), còn `align-items` căn chỉnh theo trục phụ (cross axis).'
        },
        {
          id: 'q6',
          type: 'single',
          content:
            'Trong JavaScript, từ khóa nào dùng để khai báo biến không thể gán lại giá trị tham chiếu (re-assign)?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'var' },
            { id: 'b', text: 'let' },
            { id: 'c', text: 'const' },
            { id: 'd', text: 'static' }
          ],
          correctOptionId: 'c',
          explanation:
            '`const` khai báo hằng tham chiếu (không thể gán lại bằng `=`), trong khi `let` và `var` cho phép gán lại.'
        },
        {
          id: 'q7',
          type: 'single',
          content: 'Phương thức DOM nào trả về phần tử đầu tiên khớp với bộ chọn CSS truyền vào?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'document.querySelector()' },
            { id: 'b', text: 'document.querySelectorAll()' },
            { id: 'c', text: 'document.getElementsByClassName()' },
            { id: 'd', text: 'document.getElementsByTagName()' }
          ],
          correctOptionId: 'a',
          explanation:
            '`document.querySelector()` trả về phần tử đầu tiên khớp với CSS selector (hoặc `null` nếu không tìm thấy).'
        },
        {
          id: 'q8',
          type: 'single',
          content: 'Để lưu một đối tượng JavaScript vào `localStorage`, cần chuyển đổi đối tượng đó bằng hàm nào?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'JSON.parse()' },
            { id: 'b', text: 'JSON.stringify()' },
            { id: 'c', text: 'Object.toString()' },
            { id: 'd', text: 'Array.from()' }
          ],
          correctOptionId: 'b',
          explanation:
            '`localStorage` chỉ lưu trữ chuỗi (string), nên cần `JSON.stringify()` khi lưu và `JSON.parse()` khi đọc lại.'
        },
        {
          id: 'q9',
          type: 'single',
          content:
            'Phép so sánh nào trong JavaScript kiểm tra bằng nhau nghiêm ngặt cả giá trị lẫn kiểu dữ liệu?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: '==' },
            { id: 'b', text: '=' },
            { id: 'c', text: '===' },
            { id: 'd', text: '!=' }
          ],
          correctOptionId: 'c',
          explanation:
            'Toán tử `===` (strict equality) không thực hiện ép kiểu tự động mà so sánh cả giá trị và kiểu dữ liệu.'
        },
        {
          id: 'q10',
          type: 'single',
          content: 'Thuộc tính `alt` trong thẻ `<img>` có tác dụng chính là gì?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Tự động nén dung lượng ảnh' },
            { id: 'b', text: 'Cung cấp văn bản thay thế khi ảnh lỗi và hỗ trợ trình đọc màn hình' },
            { id: 'c', text: 'Canh giữa hình ảnh theo chiều ngang' },
            { id: 'd', text: 'Đặt kích thước tối đa cho hình ảnh' }
          ],
          correctOptionId: 'b',
          explanation:
            '`alt` mô tả nội dung ảnh cho người dùng sử dụng trình đọc màn hình (accessibility), SEO và hiển thị khi ảnh không tải được.'
        }
      ]
    },
    'assets/bai-kiem-tra/de-chuyen-can-02.json': {
      id: 'chuyen-can-js-dom-02',
      title: 'Kiểm tra chuyên cần 02: JavaScript, DOM & Bất đồng bộ',
      subject: 'Lập trình Web',
      description:
        'Đánh giá kiến thức thao tác DOM, sự kiện, mảng và bất đồng bộ với Fetch API trong JavaScript. Thang điểm 10.',
      durationMinutes: 8,
      passingScore: 5,
      settings: {
        allowShuffleQuestions: true,
        allowShuffleOptions: true,
        warningThresholdSeconds: 60
      },
      questions: [
        {
          id: 'js1',
          type: 'single',
          content: 'Phương thức nào của mảng trả về một mảng mới chứa các phần tử thỏa mãn điều kiện kiểm tra?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Array.prototype.map()' },
            { id: 'b', text: 'Array.prototype.filter()' },
            { id: 'c', text: 'Array.prototype.forEach()' },
            { id: 'd', text: 'Array.prototype.findIndex()' }
          ],
          correctOptionId: 'b',
          explanation: '`filter()` lọc và trả về mảng mới gồm các phần tử mà callback trả về giá trị truthy.'
        },
        {
          id: 'js2',
          type: 'single',
          content:
            "Trong trình lắng nghe sự kiện `form.addEventListener('submit', (e) => ...)`, lệnh nào ngăn trình duyệt tải lại trang mặc định?",
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'e.stopPropagation()' },
            { id: 'b', text: 'e.preventDefault()' },
            { id: 'c', text: 'return null' },
            { id: 'd', text: 'form.reset()' }
          ],
          correctOptionId: 'b',
          explanation:
            '`e.preventDefault()` hủy hành vi mặc định của sự kiện (ở đây là submit làm reload trang).'
        },
        {
          id: 'js3',
          type: 'single',
          content: 'Hàm `fetch(url)` trong JavaScript trả về giá trị thuộc kiểu gì?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Chuỗi JSON trực tiếp' },
            { id: 'b', text: 'Đối tượng XMLHttpRequest' },
            { id: 'c', text: 'Một Promise phân giải thành đối tượng Response' },
            { id: 'd', text: 'Một mảng các byte dữ liệu' }
          ],
          correctOptionId: 'c',
          explanation: '`fetch()` hoạt động bất đồng bộ và trả về một `Promise<Response>`.'
        },
        {
          id: 'js4',
          type: 'single',
          content:
            'Với `fetch()`, thuộc tính nào trên đối tượng `response` kiểm tra xem HTTP status có nằm trong khoảng 200-299 hay không?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'response.success' },
            { id: 'b', text: 'response.ok' },
            { id: 'c', text: 'response.valid' },
            { id: 'd', text: 'response.ready' }
          ],
          correctOptionId: 'b',
          explanation:
            '`fetch()` không tự reject với lỗi HTTP 404/500, nên cần kiểm tra `if (!response.ok)` trước khi đọc dữ liệu.'
        },
        {
          id: 'js5',
          type: 'single',
          content:
            'Kỹ thuật gắn một event listener lên phần tử cha để xử lý sự kiện cho nhiều phần tử con gọi là gì?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Event Delegation (Ủy quyền sự kiện)' },
            { id: 'b', text: 'Event Throttling' },
            { id: 'c', text: 'Hoisting' },
            { id: 'd', text: 'Currying' }
          ],
          correctOptionId: 'a',
          explanation:
            'Event Delegation tận dụng cơ chế nổi bọt (bubbling) để quản lý sự kiện hiệu quả trên phần tử cha.'
        },
        {
          id: 'js6',
          type: 'single',
          content:
            'Thuộc tính nào trên phần tử DOM cho phép thêm, xóa hoặc bật/tắt class CSS một cách an toàn?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'element.className.push()' },
            { id: 'b', text: 'element.classList' },
            { id: 'c', text: 'element.styleSheet' },
            { id: 'd', text: 'element.attributes.css' }
          ],
          correctOptionId: 'b',
          explanation:
            '`element.classList` cung cấp các phương thức `.add()`, `.remove()`, `.toggle()` và `.contains()`.'
        },
        {
          id: 'js7',
          type: 'single',
          content:
            'Tại sao `textContent` thường được ưu tiên hơn `innerHTML` khi hiển thị dữ liệu do người dùng nhập?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Vì `textContent` không biên dịch chuỗi thành HTML, giúp phòng tránh tấn công XSS' },
            { id: 'b', text: 'Vì `innerHTML` không hoạt động trong thẻ `<div>`' },
            { id: 'c', text: 'Vì `textContent` tự động dịch ngôn ngữ' },
            { id: 'd', text: 'Vì `innerHTML` bị loại bỏ khỏi HTML5' }
          ],
          correctOptionId: 'a',
          explanation: 'Dùng `textContent` ngăn trình duyệt thực thi mã HTML/script độc hại (Cross-Site Scripting - XSS).'
        },
        {
          id: 'js8',
          type: 'single',
          content:
            'Khi dùng `setInterval` để tạo đồng hồ đếm ngược, cách nào giúp tránh sai lệch thời gian khi tab trình duyệt bị ngủ hoặc trễ?',
          image: null,
          points: 1,
          options: [
            { id: 'a', text: 'Giảm biến đếm đi 1 sau mỗi lần lặp mà không kiểm tra đồng hồ hệ thống' },
            { id: 'b', text: 'Tính thời gian còn lại dựa trên hiệu số giữa mốc kết thúc (`Date.now()`) và thời gian hiện tại' },
            { id: 'c', text: 'Gọi `alert()` mỗi 10 giây' },
            { id: 'd', text: 'Dùng vòng lặp `while` chặn luồng chính' }
          ],
          correctOptionId: 'b',
          explanation:
            'So sánh `deadline - Date.now()` đảm bảo thời gian đếm ngược chính xác tuyệt đối kể cả khi tab bị throttle hoặc tải lại trang.'
        }
      ]
    }
  };

  global.QuizApp = global.QuizApp || {};
  global.QuizApp.fallbackData = {
    catalog,
    examsByPath
  };
})(window);
