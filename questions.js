// ============================================================
// HOW TO ADD A QUESTION
// Copy any block below and paste it into the list. Fields:
//   topic   : group name (new names automatically get a filter chip)
//   q       : the question text
//   code    : (optional) code shown in a box under the question
//   options : the answer choices, in order (they become A, B, C, ...)
//   answer  : letters of the correct option(s), e.g. "B" or "ACD"
//   multi   : (optional) true forces "select all that apply" even if
//             only one option is correct. Otherwise it is multi-select
//             only when answer has 2+ letters.
//   why     : explanation shown after the student clicks Check
// Use `backticks` in text for inline code. Mind the commas.
// ============================================================

const QUESTIONS = [

    // ---- Basics ----
    {
      topic: "Basics",
      q: "Which best describes the SPMD model?",
      options: [
        "Single program, multiple data: every process runs the same code on different data",
        "Single process, multiple devices",
        "Several different programs run on one shared data set",
        "One process runs all the code while others wait",
      ],
      answer: "A",
      why: "SPMD means each process or thread runs the same program, but on different data (and possibly different parts of the code, depending on its rank).",
    },
    {
      topic: "Basics",
      q: "Which of the following describe WEAK scaling?",
      options: [
        "The problem size per process stays fixed",
        "The total problem size grows with the number of processes",
        "The total problem size stays fixed",
        "The problem size per process shrinks as processes are added",
      ],
      answer: "AB",
      why: "Weak scaling: fixed work per process, so the total problem grows with p. Fixed total size with shrinking work per process is strong scaling.",
    },
    {
      topic: "Basics",
      q: "A program takes 120 s on 1 process and 20 s on 8 processes. What is the parallel efficiency?",
      options: [
        "0.85",
        "6.0",
        "0.75",
        "1.33",
      ],
      answer: "C",
      why: "Speedup = 120/20 = 6. Efficiency = speedup / p = 6/8 = 0.75.",
    },
    {
      topic: "Basics",
      q: "Only 90% of a program can be parallelized (f = 0.9). By Amdahl's law, what is the maximum speedup on any number of processes?",
      options: [
        "9",
        "10",
        "0.9",
        "There is no limit",
      ],
      answer: "B",
      why: "Speedup = 1 / ((1 − f) + f/p). As p goes to infinity this is 1/(1 − f) = 1/0.1 = 10.",
    },
  
    // ---- OpenMP ----
    {
      topic: "OpenMP",
      q: "Which statements about OpenMP are true?",
      options: [
        "It uses a fork-join model of parallelism",
        "It is a shared-memory programming model",
        "By itself it can parallelize a program across several nodes of a distributed-memory machine",
        "You use compiler directives (#pragma) to mark parallel regions",
      ],
      answer: "ABD",
      why: "OpenMP is fork-join, shared-memory and directive-based. On its own it only works within one node, so you need MPI to span nodes.",
    },
    {
      topic: "OpenMP",
      q: "Which variables are private to each thread by default in an OpenMP parallel for?",
      options: [
        "The loop index variable",
        "Variables declared inside the parallel block",
        "Global variables",
        "Data allocated on the heap",
      ],
      answer: "AB",
      why: "Most variables are shared by default (globals, heap, stack variables of the main thread). The exceptions are the loop index and variables declared inside the parallel block.",
    },
    {
      topic: "OpenMP",
      q: "What is printed (any number of threads ≥ 2)?",
      code: "int val = 5;\n#pragma omp parallel for firstprivate(val)\nfor (int i = 0; i < 4; i++) { val = val + 1; }\nprintf(\"%d\\n\", val);",
      options: [
        "9",
        "5",
        "6",
        "Undefined / garbage",
      ],
      answer: "B",
      why: "firstprivate copies the value into each thread's private copy, but the private copies are discarded after the loop. The primary thread's val is still 5.",
    },
    {
      topic: "OpenMP",
      q: "What is printed?",
      code: "int val = 10;\n#pragma omp parallel for reduction(+: val)\nfor (int i = 0; i < 5; i++) { val += i; }\nprintf(\"%d\\n\", val);",
      options: [
        "10",
        "0",
        "20",
        "Undefined / garbage",
      ],
      answer: "C",
      why: "The reduction combines the private partial sums with the original value: 10 + (0+1+2+3+4) = 20.",
    },
    {
      topic: "OpenMP",
      q: "The iterations of a loop have very uneven costs (later iterations take much longer). Which schedule clause is the best fit?",
      options: [
        "schedule(static)",
        "schedule(dynamic)",
        "default(none)",
        "private(i)",
      ],
      answer: "B",
      why: "With dynamic scheduling, a thread that finishes takes the next chunk from a work queue, which balances uneven iteration costs.",
    },
  
    // ---- MPI ----
    {
      topic: "MPI",
      q: "Which must be true when a blocking MPI_Send returns in the sending process?",
      options: [
        "The matching MPI_Recv has been posted",
        "The matching MPI_Recv has returned",
        "The buffer specified in the sending process can be reused",
        "The buffer in the receiving process contains the data",
      ],
      answer: "C",
      multi: true,
      why: "Only the sender's own buffer is guaranteed to be reusable. The message may be buffered, so nothing is promised about the receiver.",
    },
    {
      topic: "MPI",
      q: "Which must be true when MPI_Isend returns?",
      options: [
        "The matching receive has been posted",
        "The send buffer can be safely reused",
        "The request can later be passed to MPI_Wait or MPI_Test",
        "The data has been delivered to the receiver",
      ],
      answer: "C",
      multi: true,
      why: "A non-blocking call only starts the operation and gives you a request. The buffer is safe to reuse only after MPI_Wait, or a true MPI_Test.",
    },
    {
      topic: "MPI",
      q: "Which must be true when a blocking MPI_Recv returns in the receiving process?",
      options: [
        "The matching send has been posted",
        "The matching send has returned",
        "The buffer specified in the receiving process contains the received data",
        "The buffer specified in the sending process can be reused",
      ],
      answer: "AC",
      why: "The data arrived, so a send must have been posted. Nothing is guaranteed about whether the send call has returned or whether the sender's buffer is reusable.",
    },
    {
      topic: "MPI",
      q: "Four processes (ranks 0 to 3), each with x = rank + 1. Rank 0 calls MPI_Reduce with MPI_SUM and root = 2. What value does the root (rank 2) get?",
      options: [
        "4",
        "6",
        "10",
        "24",
      ],
      answer: "C",
      why: "1 + 2 + 3 + 4 = 10, and it is delivered to the root only.",
    },
    {
      topic: "MPI",
      q: "Same setup (x = rank + 1 on ranks 0 to 3). Each rank calls MPI_Scan with MPI_SUM. What does rank 2 get?",
      options: [
        "3",
        "6",
        "10",
        "2",
      ],
      answer: "B",
      why: "MPI_Scan computes an inclusive prefix sum: 1 + 2 + 3 = 6 on rank 2.",
    },
    {
      topic: "MPI",
      q: "A hybrid program makes all MPI calls from the main thread, inside an OpenMP parallel region. Which thread-support level matches the lecture's definition?",
      options: [
        "MPI_THREAD_SINGLE",
        "MPI_THREAD_FUNNELED",
        "MPI_THREAD_SERIALIZED",
        "MPI_THREAD_MULTIPLE",
      ],
      answer: "B",
      why: "SINGLE: MPI only outside parallel regions. FUNNELED: only the main thread calls MPI, including inside regions. SERIALIZED: any thread, one at a time. MULTIPLE: any thread, simultaneously.",
    },
  
    // ---- Perf analysis ----
    {
      topic: "Perf analysis",
      q: "Which of these are profiling tools (aggregate data, typically sampling)?",
      options: [
        "gprof",
        "VampirTrace",
        "perf",
        "mpiP",
      ],
      answer: "ACD",
      why: "gprof, perf and mpiP are profilers. VampirTrace, Score-P, TAU and Projections are tracing tools.",
    },
    {
      topic: "Perf analysis",
      q: "Function baz is called from both foo and bar. How many nodes represent baz in the calling context tree and in the call graph?",
      options: [
        "CCT: 1, call graph: 1",
        "CCT: 2, call graph: 1",
        "CCT: 1, call graph: 2",
        "CCT: 2, call graph: 2",
      ],
      answer: "B",
      why: "A CCT has a unique node per calling context, so baz appears twice. A call graph merges nodes with the same function name into one.",
    },
    {
      topic: "Perf analysis",
      q: "Hatchet is best described as:",
      options: [
        "A measurement tool that instruments programs",
        "An analysis tool that loads profiles into a GraphFrame (a graph plus a pandas DataFrame)",
        "A parallel file system",
        "An MPI implementation",
      ],
      answer: "B",
      why: "Hatchet does not collect data. It analyzes profiles collected by other tools, using pandas to filter, prune and aggregate.",
    },
    {
      topic: "Perf analysis",
      q: "In the alpha-beta model T = α + nβ, what does 1/β represent?",
      options: [
        "Latency",
        "Bandwidth",
        "Message size",
        "Number of hops",
      ],
      answer: "B",
      why: "α is the latency, β is the time per unit of data, so 1/β is the bandwidth.",
    },
    {
      topic: "Perf analysis",
      q: "Which parallel decomposition of a 2D stencil is more iso-efficient?",
      options: [
        "1D decomposition",
        "2D decomposition",
      ],
      answer: "B",
      why: "Communication/computation is about 2p/n for 1D but only about 4√p/n for 2D, so the problem only has to grow as p (not p²) to hold efficiency constant.",
    },
  
    // ---- Algorithms ----
    {
      topic: "Algorithms",
      q: "Which statements about Cannon's 2D matrix multiply are true?",
      options: [
        "Processes are arranged in a 2D virtual grid",
        "There is an initial skew: row i of A shifted by i, column j of B shifted by j",
        "Every process keeps multiple copies of A and B",
        "Each process computes one sub-block of C",
      ],
      answer: "ABD",
      why: "Cannon's keeps one block each of A and B per process and shifts them between steps. Multiple copies of A and B is Agarwal's 3D algorithm.",
    },
    {
      topic: "Algorithms",
      q: "Which statements about Agarwal's 3D matrix multiply are true?",
      options: [
        "Processes are arranged in a 3D virtual grid",
        "There are multiple copies of A and B, one in each plane",
        "Data movement happens once before computation and once after",
        "It uses less memory per process than Cannon's",
      ],
      answer: "ABC",
      why: "Agarwal's trades memory (about p^(1/3) copies of the matrices) for less communication. Its per-process memory is larger than Cannon's.",
    },
    {
      topic: "Algorithms",
      q: "A spanning-tree reduction uses a k-ary tree with k = 4 on p = 64 processes. How many phases does it take?",
      options: [
        "2",
        "3",
        "4",
        "16",
      ],
      answer: "B",
      why: "The number of phases is log_k(p) = log_4(64) = 3.",
    },
    {
      topic: "Algorithms",
      q: "In all-to-all on a 2D mesh, why is a barrier needed between the row phase and the column phase?",
      options: [
        "To reduce latency",
        "Phase 2 forwards data received in phase 1, so phase 1 must finish first",
        "To check for deadlock",
        "Because rows and columns share the same links",
      ],
      answer: "B",
      why: "The column phase sends data that arrived during the row phase.",
    },
  
    // ---- CUDA ----
    {
      topic: "CUDA",
      q: "What is the maximum number of threads in one CUDA thread block?",
      options: [
        "256",
        "512",
        "1024",
        "2048",
      ],
      answer: "C",
      why: "A block has at most 1024 threads. A grid can have many blocks.",
    },
    {
      topic: "CUDA",
      q: "Which statements about GPU memory are true?",
      options: [
        "Shared memory is visible to all threads in the same block",
        "Local memory is physically stored in global memory",
        "Global memory is allocated with cudaMalloc",
        "Shared memory is visible to every thread in the whole grid",
      ],
      answer: "ABC",
      why: "Shared memory (__shared__) lives in the SM and is visible only within one block. Local memory is private to a thread but stored in global memory.",
    },
    {
      topic: "CUDA",
      q: "N = 1,000,000 elements, 256 threads per block, numBlocks = N/threadsPerBlock + (N % threadsPerBlock != 0). How many blocks?",
      options: [
        "3906",
        "3907",
        "4096",
        "3125",
      ],
      answer: "B",
      why: "1,000,000 / 256 = 3906 with remainder 64, so one more block is added: 3907.",
    },
    {
      topic: "CUDA",
      q: "__syncthreads() synchronizes:",
      options: [
        "All threads in the grid",
        "All threads in one block",
        "The CPU and GPU",
        "Only the threads in one warp",
      ],
      answer: "B",
      why: "It is a barrier for all threads of one block, used between loading to shared memory and computing from it.",
    },
    {
      topic: "CUDA",
      q: "What are CUDA streams mainly used for?",
      options: [
        "Overlapping kernels and memory copies",
        "Increasing the block size limit",
        "Allocating shared memory",
        "Replacing cudaMalloc",
      ],
      answer: "A",
      why: "Streams let operations such as kernels and cudaMemcpyAsync run concurrently, for example copying one chunk while computing on another.",
    },
  
    // ---- Perf issues ----
    {
      topic: "Perf issues",
      q: "Rank 0 does all of the file I/O while the other ranks sit idle. This is an example of:",
      options: [
        "Load imbalance caused by OS noise",
        "A serial bottleneck",
        "Speculative loss",
        "A race condition",
      ],
      answer: "B",
      why: "One process busy while the others wait is a serial bottleneck. Fixes include parallel or hierarchical I/O.",
    },
    {
      topic: "Perf issues",
      q: "Four processes have computational loads 23, 58, 67 and 44. What is the load imbalance (max load / mean load)?",
      options: [
        "0.72",
        "1.17",
        "1.40",
        "2.91",
      ],
      answer: "C",
      why: "Mean = 192/4 = 48. Max/mean = 67/48 ≈ 1.40. A perfectly balanced load would be 1.0.",
    },
    {
      topic: "Perf issues",
      q: "Which of these help reduce OS noise?",
      options: [
        "Running a light-weight kernel",
        "Turning off unnecessary daemons",
        "Dedicating some cores to OS daemons",
        "Running more background services",
      ],
      answer: "ABC",
      why: "Fewer, less frequent interruptions mean less jitter. More services would add noise.",
    },
    {
      topic: "Perf issues",
      q: "Which methods are scalable approaches to load balancing?",
      options: [
        "Centralized load balancing (one process gathers all the load information)",
        "Neighborhood work stealing",
        "Hierarchical load balancing",
      ],
      answer: "BC",
      why: "A centralized scheme creates a serial bottleneck as p grows. Work stealing and hierarchical schemes avoid a single point.",
    },
  
    // ---- MPI+X ----
    {
      topic: "MPI+X",
      q: "Which are reasons to use MPI+OpenMP instead of MPI everywhere?",
      options: [
        "Processes are heavy-weight",
        "Fewer processes means fewer messages and a larger grain size",
        "Threads can share data on a multi-core node",
        "It removes the need for any synchronization",
      ],
      answer: "ABC",
      why: "Hybrid reduces processes and messages and lets threads share memory, but threads still need synchronization (races).",
    },
    {
      topic: "MPI+X",
      q: "A node has 4 GPUs. Each MPI rank calls cudaSetDevice(myrank % deviceCount). Which device does global rank 5 use?",
      options: [
        "0",
        "1",
        "4",
        "5",
      ],
      answer: "B",
      why: "5 % 4 = 1. Ranks 1 and 5 would share device 1 if there are more ranks than GPUs.",
    },
  
    // ---- Networks ----
    {
      topic: "Networks",
      q: "What is the diameter of a 2D torus with 64 switches arranged as 8 × 8?",
      options: [
        "14",
        "8",
        "16",
        "4",
      ],
      answer: "B",
      why: "d-dimensional torus: ⌊s^(1/d)/2⌋ × d = ⌊8/2⌋ × 2 = 8. (The 2D mesh would be (8 − 1) × 2 = 14.)",
    },
    {
      topic: "Networks",
      q: "A 3-level fat-tree uses routers with radix k = 8. What is the maximum number of nodes?",
      options: [
        "64",
        "128",
        "256",
        "512",
      ],
      answer: "B",
      why: "k × (k/2) × (k/2) = 8 × 4 × 4 = 128.",
    },
    {
      topic: "Networks",
      q: "What is the diameter of a dragonfly network with all-to-all connections within each supernode?",
      options: [
        "2",
        "3",
        "5",
        "7",
      ],
      answer: "B",
      why: "The lecture gives 3 for all-to-all within a supernode and 5 for row-column all-to-all.",
    },
    {
      topic: "Networks",
      q: "Which approaches does the lecture give for mitigating network congestion?",
      options: [
        "Topology-aware node allocation",
        "Congestion- or flow-aware adaptive routing",
        "Topology-aware mapping of processes to nodes within a job",
        "Adding more computation to each time step",
      ],
      answer: "ABC",
      why: "In the pF3D study, the variability came entirely from communication (job placement and contention), not computation.",
    },
  
    // ---- File systems ----
    {
      topic: "File systems",
      q: "In a Lustre-style parallel file system, the metadata server (MDS) serves:",
      options: [
        "The contents of the files",
        "File metadata (ownership, permissions) and inode/directory updates",
        "MPI messages between nodes",
        "Checkpoints for the burst buffer",
      ],
      answer: "B",
      why: "File data lives on the OSTs behind the object storage servers (OSSs). The MDS handles metadata.",
    },
    {
      topic: "File systems",
      q: "How does a parallel file system improve I/O bandwidth?",
      options: [
        "By using a single fast disk",
        "By spreading reads and writes across multiple OSTs, even for a single file (striping)",
        "By compressing all data",
        "By running all I/O on one designated process",
      ],
      answer: "B",
      why: "Files can be striped within and across multiple I/O servers, so many disks work at once.",
    },
    {
      topic: "File systems",
      q: "Which are burst buffer use cases from the lecture?",
      options: [
        "Storing checkpoint data",
        "Prefetching input data",
        "Workflows that couple simulations to analysis or visualization tasks",
        "Long-term archival of data",
      ],
      answer: "ABC",
      why: "A burst buffer is fast intermediate storage (typically non-volatile memory) between the compute nodes and the parallel file system. Archiving is what tape drives are for.",
    },
    {
      topic: "File systems",
      q: "Which of these is an I/O middleware library (not high-level, not low-level)?",
      options: [
        "HDF5",
        "NetCDF",
        "MPI-IO",
        "POSIX I/O",
      ],
      answer: "C",
      why: "HDF5 and NetCDF are high-level libraries and file formats for n-dimensional data. MPI-IO is middleware, and POSIX I/O is the low-level interface.",
    },
    {
      topic: "File systems",
      q: "Which is a lightweight I/O profiling tool from Argonne National Laboratory?",
      options: [
        "Recorder",
        "Darshan",
        "Hatchet",
        "Nsight Systems",
      ],
      answer: "B",
      why: "Darshan is the lightweight profiler from Argonne. Recorder is a tracing framework for I/O from UIUC.",
    },
  ];
  